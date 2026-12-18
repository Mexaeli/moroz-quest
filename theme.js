/* Общая анимация снега. Новые страницы подключают этот файл перед </body>. */
(function () {
  const snow = document.querySelector(".snow");
  if (!snow) return;

  // Четыре обычные снежинки и пятнадцать фрактальных снежинок Коха.
  snow.innerHTML = "";
  ["❄", "❅", "❄", "❅"].forEach(symbol => {
    const flake = document.createElement("div");
    flake.className = "flake";
    flake.textContent = symbol;
    snow.appendChild(flake);
  });

  function createKochPoints(iterations) {
    let points = [[50, 12], [88, 88], [12, 88]];
    const center = [50, 62.67];
    for (let step = 0; step < iterations; step++) {
      const next = [];
      for (let i = 0; i < points.length; i++) {
        const p1 = points[i], p2 = points[(i + 1) % points.length];
        const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
        const thirdX = dx / 3, thirdY = dy / 3;
        const pA = [p1[0] + thirdX, p1[1] + thirdY];
        const pB = [p1[0] + 2 * thirdX, p1[1] + 2 * thirdY];
        const length = Math.hypot(dx, dy);
        let nx = -dy / length, ny = dx / length;
        const mx = (pA[0] + pB[0]) / 2, my = (pA[1] + pB[1]) / 2;
        if ((mx - center[0]) * nx + (my - center[1]) * ny < 0) {
          nx = -nx; ny = -ny;
        }
        const height = length * Math.sqrt(3) / 6;
        const peak = [mx + nx * height, my + ny * height];
        next.push(p1, pA, peak, pB);
      }
      points = next;
    }
    return points.map(point => point.join(",")).join(" ");
  }

  const orders = [3, 4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 7, 7];
  const colors = ["#ffffff", "#d9eaf2", "#b9a5e8"];
  orders.forEach((order, i) => {
    const flake = document.createElement("div");
    const size = 6 + Math.random() * 28.5;
    flake.className = "koch-flake";
    flake.style.left = (Math.random() * 96) + "%";
    flake.style.setProperty("--size", size + "px");
    flake.style.setProperty("--duration", (13 + Math.random() * 15) + "s");
    flake.style.setProperty("--delay", (-Math.random() * 28) + "s");
    flake.style.setProperty("--drift", (Math.random() * 80 - 40) + "px");
    flake.style.setProperty("--opacity", (0.38 + Math.random() * 0.42).toFixed(2));
    flake.style.setProperty("--flake-color", colors[i % colors.length]);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("aria-hidden", "true");
    const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    polygon.setAttribute("points", createKochPoints(order));
    svg.appendChild(polygon);
    flake.appendChild(svg);
    snow.appendChild(flake);
  });
})();

/* Управление прогрессом и возвратом к началу истории. */
(function () {
  const homePage = "index.html";
  const currentPage = (window.location.pathname.split("/").pop() || homePage).toLowerCase();

  // Единое сохранение сюжетного прогресса с полной совместимостью
  // с существующими ключами localStorage, которые используют страницы квеста.
  const progressStorageKey = "morozQuestProgress";
  const progressKeys = new Set([
    "investigationPath",
    "tracksAnswerCorrect",
    "visitedInvestigation",
    "visitedRaven",
    "followedTracksFromResult",
    "visitedAnimals",
    "visitedTrail",
    "visitedInn",
    "moroz-quest-vasilisa-completed",
    "koscheiPasswordAccepted",
    "koscheiPasswordCorrect",
    "koscheiPlayerOrder"
  ]);

  const questStorage = window.localStorage;
  const nativeGetItem = Storage.prototype.getItem;
  const nativeSetItem = Storage.prototype.setItem;
  const nativeRemoveItem = Storage.prototype.removeItem;
  const nativeClear = Storage.prototype.clear;

  let savedProgress = {};
  try {
    const storedProgress = nativeGetItem.call(questStorage, progressStorageKey);
    if (storedProgress) {
      const parsedProgress = JSON.parse(storedProgress);
      if (parsedProgress && typeof parsedProgress === "object" && !Array.isArray(parsedProgress)) {
        savedProgress = parsedProgress;
      }
    }
  } catch (error) {
    savedProgress = {};
  }

  // Старые ключи имеют приоритет: так уже накопленный прогресс не перезаписывается.
  progressKeys.forEach(function (key) {
    const legacyValue = nativeGetItem.call(questStorage, key);
    if (legacyValue !== null) {
      savedProgress[key] = legacyValue;
    } else if (Object.prototype.hasOwnProperty.call(savedProgress, key)) {
      nativeSetItem.call(questStorage, key, String(savedProgress[key]));
    }
  });

  function saveUnifiedProgress() {
    try {
      nativeSetItem.call(questStorage, progressStorageKey, JSON.stringify(savedProgress));
    } catch (error) {
      // Даже если общий снимок не удалось записать, исходные ключи остаются сохранены.
    }
  }

  saveUnifiedProgress();

  // Любая существующая запись флага автоматически обновляет общий снимок.
  Storage.prototype.setItem = function (key, value) {
    nativeSetItem.call(this, key, value);
    if (this === questStorage && progressKeys.has(String(key))) {
      savedProgress[String(key)] = String(value);
      saveUnifiedProgress();
    }
  };

  // Удаление отдельного флага также отражается в общем снимке.
  Storage.prototype.removeItem = function (key) {
    nativeRemoveItem.call(this, key);
    if (this === questStorage && progressKeys.has(String(key))) {
      delete savedProgress[String(key)];
      saveUnifiedProgress();
    }
  };

  // Полный сброс квеста по-прежнему очищает всё хранилище целиком.
  Storage.prototype.clear = function () {
    return nativeClear.call(this);
  };


  // Не позволяем кнопке браузера возвращать игрока на уже пройденные развилки.
  if (currentPage !== homePage) {
    const currentUrl = window.location.href;
    history.pushState({ winterQuestPage: currentPage }, "", currentUrl);
    window.addEventListener("popstate", function () {
      history.pushState({ winterQuestPage: currentPage }, "", currentUrl);
    });
  }

  // После выбора на странице рассказа альтернативная ветка становится недоступной.
  const chosenPath = localStorage.getItem("investigationPath");
  if (currentPage === "story.html" && (chosenPath === "tracks" || chosenPath === "animals")) {
    document.querySelectorAll(".choices .choice").forEach(function (link) {
      const isTracks = link.getAttribute("href") === "investigation.html";
      const isAnimals = link.getAttribute("href") === "animals.html";
      if ((chosenPath === "tracks" && isAnimals) || (chosenPath === "animals" && isTracks)) {
        link.hidden = true;
      }
    });
  }

  // Если выбран путь через зверей, нельзя попасть на страницу неверного ответа.
  // При правильном решении переход к следам разрешён независимо от выбранной ветки.
  if (
    localStorage.getItem("investigationPath") === "animals" &&
    ["tracks_wrong.html"].includes(currentPage)
  ) {
    window.location.replace("animals.html");
    return;
  }

  // Фиксируем посещение ключевых страниц. Флаги сохраняются между сеансами.
  if (currentPage === "tracks_result.html") {
    localStorage.setItem("visitedInvestigation", "true");
  }
  if (currentPage === "raven.html") {
    localStorage.setItem("visitedRaven", "true");
  }

  // Убираем старые ссылки на главную: вместо них остаётся единая кнопка сброса справа.
  document.querySelectorAll('a[href="index.html"], a[href="./index.html"], a[href="/moroz-quest/"]').forEach(function (link) {
    link.remove();
  });

  const style = document.createElement("style");
  style.textContent = `
    .quest-reset-button {
      position: fixed; right: 18px; bottom: 16px; z-index: 10000;
      padding: 7px 13px !important;
      border: 1px solid rgba(243,174,52,.7) !important;
      border-radius: 3px !important;
      background: rgba(10,19,32,.58) !important;
      color: #aebdce !important;
      font: 13px Georgia, "Times New Roman", serif !important;
      letter-spacing: .2px !important; text-decoration: none;
      cursor: pointer; opacity: .95; box-shadow: none !important;
      transition: background .3s, color .3s, border-color .3s, opacity .3s;
    }
    .quest-reset-button:hover {
      background: rgba(243,174,52,.12) !important;
      color: #f3ae34 !important;
      border: 1px solid #f3ae34 !important;
      opacity: 1;
      transform: none !important;
      box-shadow: none !important;
    }
    .quest-reset-backdrop {
      position: fixed; inset: 0; z-index: 10001; display: flex;
      align-items: center; justify-content: center; padding: 20px;
      background: rgba(0,0,0,.72);
    }
    .quest-reset-dialog {
      width: min(440px, 100%); padding: 28px 24px;
      border: 1px solid rgba(216,183,106,.75); border-radius: 5px;
      background: radial-gradient(circle at 50% 0%, #263b59, #090f2b 75%);
      box-shadow: 0 18px 60px rgba(0,0,0,.5); text-align: center;
      color: #f2eee8; font-family: Georgia, "Times New Roman", serif;
    }
    .quest-reset-dialog h2 { margin: 0 0 14px; color: #d8b76a; font-size: 23px; font-weight: normal; }
    .quest-reset-dialog p { margin: 0; color: #d8e0ea; font-size: 16px; line-height: 1.6; }
    .quest-reset-actions { display: flex; justify-content: center; gap: 12px; margin-top: 24px; }
    .quest-reset-actions button {
      min-width: 90px; padding: 10px 20px; border: 1px solid #d8b76a;
      border-radius: 3px; background: rgba(20,30,46,.85); color: #f4f0e6;
      font: 15px Georgia, "Times New Roman", serif; cursor: pointer;
    }
    .quest-reset-actions button:hover { filter: brightness(1.12); }
    @media (max-width: 480px) {
      .quest-reset-button { right: 10px; bottom: 10px; padding: 6px 10px !important; font-size: 12px !important; }
    }
  `;
  document.head.appendChild(style);

  function showResetWarning() {
    if (document.querySelector(".quest-reset-backdrop")) return;
    const backdrop = document.createElement("div");
    backdrop.className = "quest-reset-backdrop";
    backdrop.innerHTML = `
      <section class="quest-reset-dialog" role="dialog" aria-modal="true" aria-labelledby="quest-reset-title">
        <h2 id="quest-reset-title">Вернуться к началу истории?</h2>
        <p>Если вернуться к началу, весь накопленный прогресс будет сброшен. Вы уверены, что хотите начать сначала?</p>
        <div class="quest-reset-actions">
          <button type="button" data-reset-confirm>Да</button>
          <button type="button" data-reset-cancel>Нет</button>
        </div>
      </section>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector("[data-reset-cancel]").addEventListener("click", function () {
      backdrop.remove();
    });
    backdrop.querySelector("[data-reset-confirm]").addEventListener("click", function () {
      localStorage.clear();
      sessionStorage.clear();
      window.location.href = homePage;
    });
    backdrop.addEventListener("click", function (event) {
      if (event.target === backdrop) backdrop.remove();
    });
  }

  // На главной странице кнопка сброса не нужна: игрок ещё не начал историю.
  if (currentPage !== homePage) {
    const resetButton = document.createElement("button");
    resetButton.type = "button";
    resetButton.className = "quest-reset-button";
    resetButton.textContent = "Вернуться к началу истории";
    resetButton.addEventListener("click", showResetWarning);
    document.body.appendChild(resetButton);
  }

  // Старые ссылки на главную также требуют подтверждения и сбрасывают прогресс.
  document.addEventListener("click", function (event) {
    const link = event.target.closest('a[href="index.html"], a[href="./index.html"], a[href="/moroz-quest/"]');
    if (!link) return;
    event.preventDefault();
    showResetWarning();
  });
})();
