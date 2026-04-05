/*
 * Simple In-Memory Cache
 * For production, replace with Redis using same interface.
 * TTL-based expiration for automatic cleanup.
 */

let cacheStore = new Map();

// get item from cache
function get(key) {
  let item = cacheStore.get(key);
  
  if (!item) {
    return null;
  }
  
  // check if expired
  if (item.expiresAt && Date.now() > item.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  
  return item.value;
}

// set item in cache with optional TTL (in seconds)
function set(key, value, ttlSeconds) {
  let item = {
    value: value,
    expiresAt: ttlSeconds ? Date.now() + (ttlSeconds * 1000) : null
  };
  
  cacheStore.set(key, item);
}

// delete item from cache
function del(key) {
  cacheStore.delete(key);
}

// delete items matching pattern (e.g., "dashboard:*")
function delPattern(pattern) {
  let regex = new RegExp('^' + pattern.replace('*', '.*') + '$');
  
  for (let key of cacheStore.keys()) {
    if (regex.test(key)) {
      cacheStore.delete(key);
    }
  }
}

// clear entire cache
function clear() {
  cacheStore.clear();
}

// get cache stats
function stats() {
  return {
    size: cacheStore.size,
    keys: Array.from(cacheStore.keys())
  };
}

// cleanup expired entries periodically
let cleanupInterval = null;

function startCleanup() {
  if (cleanupInterval) return;
  if (process.env.NODE_ENV === 'test') return;
  
  cleanupInterval = setInterval(function() {
    let now = Date.now();
    for (let [key, item] of cacheStore) {
      if (item.expiresAt && now > item.expiresAt) {
        cacheStore.delete(key);
      }
    }
  }, 60000);
  
  if (cleanupInterval.unref) {
    cleanupInterval.unref();
  }
}

startCleanup();

module.exports = {
  get,
  set,
  del,
  delPattern,
  clear,
  stats
};
