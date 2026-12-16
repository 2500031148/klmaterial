(function (root) {
  'use strict';

  var BOOKMARKS_KEY = 'klm-bookmarks-v1';
  var RECENTS_KEY = 'klm-recent-v1';
  var MAX_BOOKMARKS = 24;
  var MAX_RECENTS = 6;

  function resolveStorage(storage) {
    if (storage) return storage;
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (e) {
      return null;
    }
  }

  function readArray(key, storage) {
    var s = resolveStorage(storage);
    if (!s) return [];
    try {
      var parsed = JSON.parse(s.getItem(key) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeArray(key, arr, storage) {
    var s = resolveStorage(storage);
    if (!s) return;
    try {
      s.setItem(key, JSON.stringify(arr));
    } catch (e) {
      // Ignore storage quota or blocked storage errors
    }
  }

  function getBookmarks(storage) {
    return readArray(BOOKMARKS_KEY, storage).filter(function (item) {
      return item && typeof item.folder === 'string' && typeof item.name === 'string';
    });
  }

  function isBookmarked(folder, name, storage) {
    var list = getBookmarks(storage);
    return list.some(function (item) {
      return item.folder === folder && item.name === name;
    });
  }

  function toggleBookmark(folder, name, storage) {
    if (!folder || !name) return false;
    var list = getBookmarks(storage);
    var idx = list.findIndex(function (item) {
      return item.folder === folder && item.name === name;
    });
    if (idx !== -1) {
      list.splice(idx, 1);
      writeArray(BOOKMARKS_KEY, list, storage);
      return false;
    }
    list.unshift({ folder: folder, name: name, addedAt: Date.now() });
    if (list.length > MAX_BOOKMARKS) list = list.slice(0, MAX_BOOKMARKS);
    writeArray(BOOKMARKS_KEY, list, storage);
    return true;
  }

  function getRecents(storage) {
    return readArray(RECENTS_KEY, storage).filter(function (item) {
      return item && typeof item.type === 'string' && typeof item.folder === 'string';
    });
  }

  function recordRecent(entry, storage) {
    if (!entry || !entry.type || !entry.folder) return getRecents(storage);
    var list = getRecents(storage);
    var keyMatch = function (item) {
      return item.type === entry.type && item.folder === entry.folder && (item.name || '') === (entry.name || '');
    };
    list = list.filter(function (item) { return !keyMatch(item); });
    var next = { type: entry.type, folder: entry.folder, visitedAt: Date.now() };
    if (entry.name) next.name = entry.name;
    list.unshift(next);
    if (list.length > MAX_RECENTS) list = list.slice(0, MAX_RECENTS);
    writeArray(RECENTS_KEY, list, storage);
    return list;
  }

  var api = {
    getBookmarks: getBookmarks,
    isBookmarked: isBookmarked,
    toggleBookmark: toggleBookmark,
    getRecents: getRecents,
    recordRecent: recordRecent
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KLStore = api;
})(typeof window !== 'undefined' ? window : null);
