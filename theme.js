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