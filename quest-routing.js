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

  function hasFlag(key) {
    try {
      return localStorage.getItem(key) === "true";
    } catch (error) {
      return false;
    }
  }

  function pageAccess() {
    const page = window.location.pathname.split("/").pop() || "index.html";
    const vasilisaCompleted = hasFlag("moroz-quest-vasilisa-completed");
    const innVisited = hasFlag("visitedInn");
    const tavernUnlockedByTracks = hasFlag("tavernUnlockedByTracks");
    const ravenVisited = hasFlag("visitedRaven");
    const animalsVisited = hasFlag("visitedAnimals");
    const tracksCorrect = hasFlag("tracksAnswerCorrect");
    const passwordAccepted = hasFlag("koscheiPasswordAccepted");
    const passwordCorrect = hasFlag("koscheiPasswordCorrect");
    let redirectTo = null;

    if (page === "raven.html" && !hasFlag("animalsCompleted")) {
      redirectTo = "animals.html";
    } else if (page === "vasilisa.html" && !ravenVisited) {
      redirectTo = hasFlag("animalsCompleted") ? "raven.html" : "animals.html";
    } else if (page === "korchma.html" && !tracksCorrect) {
      redirectTo = "tracks_result.html";
    } else if (page === "koschei_path.html" && !vasilisaCompleted && !(innVisited && tracksCorrect && tavernUnlockedByTracks && !animalsVisited && !ravenVisited)) {
      if (ravenVisited) redirectTo = "vasilisa.html";
      else if (tracksCorrect && !tavernUnlockedByTracks) redirectTo = "trail.html";
      else if (tracksCorrect) redirectTo = "korchma.html";
      else redirectTo = "investigation.html";
    } else if (page === "koschei.html") {
      const allSwampTasksCompleted = Number(localStorage.getItem("morozQuestSwampProgress")) === 3;
      if (!passwordCorrect && !allSwampTasksCompleted) {
        redirectTo = passwordAccepted ? "swamp.html" : "koschei_path.html";
      }
    }

    if (redirectTo) {
      window.location.replace(redirectTo);
      return false;
    }

    if (page === "raven.html") {
      try { localStorage.setItem("visitedRaven", "true"); } catch (error) {}
    }
    if (page === "korchma.html") {
      try {
        localStorage.setItem("visitedInn", "true");
        if (tracksCorrect && !animalsVisited && !ravenVisited) {
          localStorage.setItem("tavernUnlockedByTracks", "true");
        } else {
          localStorage.removeItem("tavernUnlockedByTracks");
        }
      } catch (error) {}
    }
    return true;
  }

  if (!pageAccess()) return;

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
