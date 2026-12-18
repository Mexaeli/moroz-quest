(() => {
  let routeTablePromise;

  function loadRouteTable() {
    if (!routeTablePromise) {
      routeTablePromise = fetch("quest-data.json", { cache: "no-store" })
        .then(response => {
          if (!response.ok) throw new Error("Не удалось загрузить таблицу маршрутов.");
          return response.json();
        });
    }
    return routeTablePromise;
  }

  function getRoute(table, key) {
    return key.split(".").reduce((value, part) => value == null ? undefined : value[part], table.routes);
  }

  window.questNavigate = async function (key) {
    try {
      const table = await loadRouteTable();
      const route = getRoute(table, key);
      const destination = typeof route === "string" ? route : route && route.page;
      if (!destination) throw new Error("Не найден маршрут: " + key);
      window.location.assign(destination);
    } catch (error) {
      console.error(error);
      alert("Не удалось перейти на следующую страницу. Обновите страницу и попробуйте ещё раз.");
    }
  };

  function activateRoute(element) {
    const key = element && element.getAttribute("data-route-key");
    if (!key) return;
    window.questNavigate(key);
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("[data-route-key]");
    if (!link) return;
    event.preventDefault();
    activateRoute(link);
  });

  document.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const link = event.target.closest('[data-route-key][role="link"]');
    if (!link) return;
    event.preventDefault();
    activateRoute(link);
  });
})();