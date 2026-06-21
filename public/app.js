const chart = new Chart(

document.getElementById("chart"),

{
    type:"bar",

    data:{

        labels:[
            "Redis Hit",
            "Redis Miss",
            "Mem Hit",
            "Mem Miss"
        ],

        datasets:[{

            label:"Requests",

            data:[0,0,0,0]

        }]
    }
});

async function refresh(){

    const res =
    await fetch("/stats");

    const data =
    await res.json();

    const s =
    data.stats;

    redisHit.innerText =
    s.redisHit;

    redisMiss.innerText =
    s.redisMiss;

    memHit.innerText =
    s.memHit;

    memMiss.innerText =
    s.memMiss;

    invalidation.innerText =
    s.invalidation;

    eviction.innerText =
    s.eviction;

    cdnHit.innerText =
    s.cdnHit;

    cdnMiss.innerText =
    s.cdnMiss;

    chart.data.datasets[0].data = [

        s.redisHit,
        s.redisMiss,

        s.memHit,
        s.memMiss
    ];

    chart.update();

    logs.innerHTML =
    data.logs.map(

    l => `
    <div>
      [${l.time}]
      ${l.message}
    </div>`

    ).join("");
}

setInterval(refresh,1000);

function redisTest(){
 fetch("/simulate/redis");
}

function memcachedTest(){
 fetch("/simulate/memcached");
}

function invalidateCache(){
 fetch("/simulate/invalidate");
}

function evictionTest(){
 fetch("/simulate/eviction");
}

function cdnTest(){
 fetch("/simulate/cdn");
}