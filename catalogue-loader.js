/* Medical Mithra - Common Drug Codes for India catalogue loader
 * Place medicine-catalogue.json.gz beside this file on the same static site.
 * The catalogue is informational, not a prescribing engine.
 */
(function (global) {
  "use strict";
  let cataloguePromise;

  async function loadCatalogue(url) {
    if (!cataloguePromise) {
      cataloguePromise = fetch(url || "./medicine-catalogue.json.gz", { cache: "force-cache" })
        .then(function (r) {
          if (!r.ok) throw new Error("Medicine catalogue download failed: " + r.status);
          if (typeof DecompressionStream === "undefined") {
            throw new Error("This browser does not support gzip decompression. Use the uncompressed JSON build.");
          }
          return r.arrayBuffer();
        })
        .then(async function (bytes) {
          const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
          return JSON.parse(await new Response(stream).text());
        })
        .catch(function (err) { cataloguePromise = null; throw err; });
    }
    return cataloguePromise;
  }

  function searchMedicines(db, query, limit) {
    const q = String(query || "").trim().toLocaleLowerCase();
    if (!q) return [];
    const max = Math.max(1, Math.min(Number(limit) || 20, 100));
    const genericById = new Map(db.generics.map(function (g) { return [g[0], g]; }));
    const results = [];
    for (const b of db.brands) {
      const name = String(b[1] || "");
      if (name.toLocaleLowerCase().includes(q)) {
        const g = genericById.get(b[2]);
        results.push({
          brandId: b[0], brandName: name, genericId: b[2],
          genericName: g ? g[1] : "",
          productName: db.products[b[3]] || "",
          supplier: db.suppliers[b[4]] || "",
          licenseStatus: b[6] || "UNKNOWN",
          lastUpdated: b[8] || "",
          indication: g ? g[6] : "",
          contraindication: g ? g[7] : "",
          interactions: g ? g[8] : "",
          therapeuticRole: g ? g[5] : "",
          doseForm: g ? (db.forms[g[4]] || "") : "",
          route: g ? String(g[3] || "").split("+").map(id => db.routes[id] || id).join(", ") : ""
        });
        if (results.length >= max) break;
      }
    }
    if (results.length < max) {
      for (const g of db.generics) {
        if (String(g[1] || "").toLocaleLowerCase().includes(q)) {
          results.push({
            brandId: "", brandName: "", genericId: g[0],
            genericName: g[1], productName: "", supplier: "",
            licenseStatus: "", lastUpdated: g[11] || "",
            indication: g[6] || "", contraindication: g[7] || "",
            interactions: g[8] || "", therapeuticRole: g[5] || "",
            doseForm: db.forms[g[4]] || "",
            route: String(g[3] || "").split("+").map(id => db.routes[id] || id).join(", ")
          });
          if (results.length >= max) break;
        }
      }
    }
    return results;
  }

  global.MedicalMithraCatalogue = {
    load: loadCatalogue,
    search: searchMedicines
  };
})(window);
