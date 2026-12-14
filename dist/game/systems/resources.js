export function createResourceSystem({loadArt, prepareNavigation, ui}) {
  let promise;
  function load() {
    if (promise) return promise;
    promise = loadArt((done, total) => ui.renderLoading(Math.round(done / total * 100)))
      .then(() => {
        prepareNavigation();
        ui.renderReady();
        return true;
      })
      .catch(error => {
        console.error(error);
        promise = null;
        ui.renderLoadError();
        return false;
      });
    return promise;
  }
  return {load};
}
