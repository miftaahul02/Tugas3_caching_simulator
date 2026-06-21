class LRUCache {

    constructor(limit = 5) {
        this.limit = limit;
        this.cache = new Map();
    }

    put(key, value) {

        if (this.cache.has(key))
            this.cache.delete(key);

        this.cache.set(key, value);

        if (this.cache.size > this.limit) {

            const oldest =
                this.cache.keys().next().value;

            this.cache.delete(oldest);

            return oldest;
        }

        return null;
    }
}

module.exports = LRUCache;