const express = require("express");
const redis = require("redis");

const LRUCache = require("./cache/lru");

const app = express();

app.set("view engine", "ejs");
app.use(express.static("public"));

/*
=================================
REDIS
=================================
*/
const redisClient = redis.createClient();

redisClient.on("error", (err) => {
    console.error("Redis Error:", err);
});

(async () => {
    try {
        await redisClient.connect();
        console.log("Redis Connected");
    } catch (err) {
        console.error("Failed to connect Redis:", err);
    }
})();

/*
=================================
MEMCACHED SIMULATOR
=================================
*/
const memcachedCache = new Map();

/*
=================================
LRU CACHE
=================================
*/
const lru = new LRUCache(5);

/*
=================================
STATISTICS
=================================
*/
const stats = {

    redisHit: 0,
    redisMiss: 0,

    memHit: 0,
    memMiss: 0,

    invalidation: 0,
    eviction: 0,

    cdnHit: 0,
    cdnMiss: 0
};

/*
=================================
LOGS
=================================
*/
const logs = [];

function addLog(message) {

    logs.unshift({
        time: new Date().toLocaleTimeString(),
        message
    });

    if (logs.length > 20)
        logs.pop();
}

/*
=================================
FAKE DATABASE
=================================
*/
function fakeDB(id) {

    return new Promise(resolve => {

        setTimeout(() => {

            resolve({
                id,
                name: "Data " + id,
                source: "Database"
            });

        }, 1000);

    });

}

/*
=================================
HOME
=================================
*/
app.get("/", (req, res) => {
    res.render("index");
});

/*
=================================
GET STATS
=================================
*/
app.get("/stats", (req, res) => {

    res.json({
        stats,
        logs
    });

});

/*
=================================
REDIS SIMULATION
=================================
*/
app.get("/simulate/redis", async (req, res) => {

    try {

        const key = "user:1";

        const cache =
            await redisClient.get(key);

        if (cache) {

            stats.redisHit++;

            addLog("REDIS HIT");

            return res.json({
                status: "hit",
                source: "Redis"
            });
        }

        stats.redisMiss++;

        addLog("REDIS MISS");

        const data =
            await fakeDB(1);

        await redisClient.setEx(
            key,
            60,
            JSON.stringify(data)
        );

        res.json({
            status: "miss",
            source: "Database"
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: err.message
        });
    }

});

/*
=================================
MEMCACHED SIMULATION
=================================
*/
app.get("/simulate/memcached", async (req, res) => {

    try {

        const key = "product:1";

        const cache =
            memcachedCache.get(key);

        if (cache) {

            stats.memHit++;

            addLog("MEMCACHED HIT");

            return res.json({
                status: "hit",
                source: "Memcached"
            });
        }

        stats.memMiss++;

        addLog("MEMCACHED MISS");

        const data =
            await fakeDB(1);

        memcachedCache.set(
            key,
            JSON.stringify(data)
        );

        res.json({
            status: "miss",
            source: "Database"
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: err.message
        });
    }

});

/*
=================================
CACHE INVALIDATION
=================================
*/
app.get("/simulate/invalidate", async (req, res) => {

    try {

        await redisClient.del("user:1");

        memcachedCache.delete("product:1");

        stats.invalidation++;

        addLog("CACHE INVALIDATED");

        res.json({
            success: true
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: err.message
        });
    }

});

/*
=================================
LRU EVICTION
=================================
*/
app.get("/simulate/eviction", (req, res) => {

    const random =
        Math.floor(Math.random() * 1000);

    const evicted =
        lru.put(random, "data");

    if (evicted !== null) {

        stats.eviction++;

        addLog(
            `LRU EVICTED KEY ${evicted}`
        );
    } else {

        addLog(
            `LRU INSERT KEY ${random}`
        );
    }

    res.json({
        success: true
    });

});

/*
=================================
CDN SIMULATION
=================================
*/
let cdnCached = false;

app.get("/simulate/cdn", (req, res) => {

    if (cdnCached) {

        stats.cdnHit++;

        addLog("CDN HIT");

        return res.json({
            status: "hit"
        });
    }

    stats.cdnMiss++;

    addLog("CDN MISS");

    cdnCached = true;

    res.json({
        status: "miss"
    });

});

/*
=================================
RESET CDN
=================================
*/
app.get("/simulate/reset-cdn", (req, res) => {

    cdnCached = false;

    addLog("CDN CACHE CLEARED");

    res.json({
        success: true
    });

});

/*
=================================
SERVER
=================================
*/
app.listen(3000, () => {

    console.log(
        "Server running on http://localhost:3000"
    );

})