// ====================================
// Supabase — Materials Metadata
// Tracks downloads, ratings, and views
// Free tier: 500MB, no credit card needed
// ====================================

(function () {
  'use strict';

  // ─── Supabase Config ─────────────────────────────────
  // Note: SUPABASE_ANON_KEY is a public client key. Security relies on
  // strict Row Level Security (see supabase-rls-policies.sql).
  const SUPABASE_URL = "https://eygokxdsdmoalyclurwv.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5Z29reGRzZG1vYWx5Y2x1cnd2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIxOTM3NTIsImV4cCI6MjA4Nzc2OTc1Mn0.4KwjN2oIhajzj-ERiplfZUIbcajBN2far035eo8dOv8";

  let supabaseClient = null;
  let isDbReady = false;

  // Load Supabase client library (reuse global UMD build if present, else ESM)
  async function loadSupabase() {
    if (SUPABASE_URL === "YOUR_SUPABASE_URL") {
      console.warn('[supabase-db] Supabase not configured. Database features disabled.');
      return false;
    }

    try {
      let createClientFn = window.supabase && window.supabase.createClient;
      if (!createClientFn) {
        const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
        createClientFn = mod.createClient;
      }
      supabaseClient = createClientFn(SUPABASE_URL, SUPABASE_ANON_KEY);
      isDbReady = true;
      console.log('[supabase-db] Connected.');
      return true;
    } catch (error) {
      console.error('[supabase-db] Init failed:', error);
      return false;
    }
  }

  // ─── Document ID Helper ─────────────────────────────
  function getDocId(folder, fileName) {
    return (folder + '_' + fileName).replace(/[\/\\.#$\[\]]/g, '_');
  }

  // ─── Track Download (via RPC for security) ──────────
  async function trackDownload(folder, fileName) {
    if (!isDbReady) return;
    const docId = getDocId(folder, fileName);

    try {
      await supabaseClient.rpc('increment_download', {
        p_doc_id: docId,
        p_folder: folder,
        p_file_name: fileName
      });
    } catch (error) {
      console.error('[supabase-db] Track download error:', error);
    }
  }

  // ─── Track View (via RPC for security) ──────────────
  async function trackView(folder, fileName) {
    if (!isDbReady) return;
    const docId = getDocId(folder, fileName);

    try {
      await supabaseClient.rpc('increment_view', {
        p_doc_id: docId,
        p_folder: folder,
        p_file_name: fileName
      });
    } catch (error) {
      // Silently fail — views are non-critical
    }
  }

  // ─── Rate Material (via RPC for security) ───────────
  async function rateMaterial(folder, fileName, star) {
    if (!isDbReady) return { success: false };

    const docId = getDocId(folder, fileName);
    const ratedKey = 'rated_' + docId;

    if (sessionStorage.getItem(ratedKey)) {
      return { success: false, message: 'Already rated this session' };
    }

    try {
      const { data, error } = await supabaseClient.rpc('submit_rating', {
        p_doc_id: docId,
        p_folder: folder,
        p_file_name: fileName,
        p_star: star
      });

      if (error) throw error;

      sessionStorage.setItem(ratedKey, 'true');
      return { success: true, rating: data.new_rating, count: data.new_count };
    } catch (error) {
      console.error('[supabase-db] Rate error:', error);
      return { success: false, message: error.message };
    }
  }

  // ─── Get All Metadata ───────────────────────────────
  async function getAllMetadata() {
    if (!isDbReady) return new Map();

    try {
      const { data, error } = await supabaseClient
        .from('materials')
        .select('doc_id, downloads, rating, rating_count, views');

      if (error) throw error;

      const metadata = new Map();
      (data || []).forEach(function (row) {
        metadata.set(row.doc_id, {
          downloads: row.downloads || 0,
          rating: row.rating || 0,
          ratingCount: row.rating_count || 0,
          views: row.views || 0
        });
      });
      return metadata;
    } catch (error) {
      console.error('[supabase-db] Get metadata error:', error);
      return new Map();
    }
  }

  // ─── Get Single Material Metadata ───────────────────
  async function getMetadata(folder, fileName) {
    if (!isDbReady) return null;
    const docId = getDocId(folder, fileName);

    try {
      const { data, error } = await supabaseClient
        .from('materials')
        .select('*')
        .eq('doc_id', docId)
        .maybeSingle();

      if (error) return null;
      return data;
    } catch (error) {
      return null;
    }
  }

  // ─── Initialize ─────────────────────────────────────
  const readyPromise = loadSupabase();

  // Export for use in other scripts
  window.supabaseDB = {
    get isReady() { return isDbReady; },
    ready: readyPromise,
    trackDownload: trackDownload,
    trackView: trackView,
    rateMaterial: rateMaterial,
    getAllMetadata: getAllMetadata,
    getMetadata: getMetadata,
    getDocId: getDocId
  };
})();
