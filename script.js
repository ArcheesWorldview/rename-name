(function () {
  var root = document.getElementById("groups");
  var tocList = document.getElementById("toc-groups");
  var counter = document.getElementById("counter");
  var search = document.getElementById("search");
  var checkBox = document.getElementById("check");
  var missing = [];
  var total = 0;
  var problems = [];

  // русский алфавит (е и ё учитываются правильно)
  var collator = new Intl.Collator("ru", { sensitivity: "base", numeric: true });

  function rowName(r) {
    return Array.isArray(r) && typeof r[0] === "string" ? r[0] : "";
  }

  // строки группы по алфавиту; i — исходный номер строки в data.js (для сообщений об ошибках)
  function sortedRows(g) {
    return g.rows
      .map(function (r, i) { return { r: r, i: i }; })
      .sort(function (a, b) { return collator.compare(rowName(a.r), rowName(b.r)); });
  }

  // группы по алфавиту, «Другое» всегда в конце
  function sortedGroups() {
    return GROUPS.slice().sort(function (a, b) {
      if (a.id === "other") return 1;
      if (b.id === "other") return -1;
      return collator.compare(a.title, b.title);
    });
  }

  function isNewFile(file) {
    return typeof NEW_ITEMS !== "undefined" && NEW_ITEMS.indexOf(file) !== -1;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function copyText(text, btn) {
    function done() {
      var old = btn.textContent;
      btn.textContent = "скопировано!";
      setTimeout(function () { btn.textContent = old; }, 900);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {});
    } else {
      var t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      document.body.removeChild(t);
    }
  }

  function makeImage(file, alt) {
    var wrap = el("div", "pic");
    var img = document.createElement("img");
    img.src = "images/" + file + ".png";
    img.alt = alt;
    img.loading = "lazy";
    img.decoding = "async";
    img.onload = function () {
      // картинка меньше рамки (с учётом плотности экрана) — увеличиваем чётко, без размытия
      var box = (wrap.clientWidth || 80) * (window.devicePixelRatio || 1);
      if (img.naturalWidth && img.naturalWidth <= box) img.className = "px";
    };
    img.onerror = function () {
      missing.push("images/" + file + ".png");
      wrap.className = "pic empty";
      wrap.textContent = "нет\nфото";
      showMissing();
    };
    wrap.appendChild(img);
    return wrap;
  }

  function showMissing() {
    if (!checkBox || location.search.indexOf("check") === -1) return;
    checkBox.hidden = false;
    checkBox.textContent = "Не хватает картинок (" + missing.length + "):\n" + missing.join("\n");
  }

  sortedGroups().forEach(function (g) {
    // оглавление
    var li = el("li");
    var a = el("a", null, g.title);
    a.href = "#" + g.id;
    var groupHasNew = g.rows.some(function (r) {
      return Array.isArray(r) && isNewFile(r[1]);
    });
    if (groupHasNew) a.appendChild(el("span", "new", "новое!"));
    li.appendChild(a);
    tocList.appendChild(li);

    // раздел
    var sec = el("section", "group");
    sec.id = g.id;
    sec.appendChild(el("h3", null, g.title));

    var table = el("table");
    var head = el("thead");
    var hr = el("tr");
    ["Модель", "Название (вводить в наковальне)", "Предмет"].forEach(function (t) {
      hr.appendChild(el("th", null, t));
    });
    head.appendChild(hr);
    table.appendChild(head);

    var body = el("tbody");
    sortedRows(g).forEach(function (o) {
      var r = o.r, i = o.i;
      if (!Array.isArray(r) || typeof r[0] !== "string") {
        problems.push("Группа «" + g.title + "», строка " + (i + 1) +
          " не прочиталась. Проверь запятую в конце строки " + i +
          " (и кавычки) в data.js.");
        return;
      }
      total++;
      var name = r[0], file = r[1];
      var item = r[2] || g.item;
      var mc = r[3] || g.mc;
      var note = r[4] || "";

      var tr = el("tr");
      var isNew = isNewFile(file);
      tr.setAttribute("data-search", (name + " " + item + " " + mc + " " + note + (isNew ? " новое" : "")).toLowerCase());

      var td1 = el("td", "c-pic");
      td1.appendChild(makeImage(file, "Модель: " + name));
      tr.appendChild(td1);

      var td2 = el("td", "c-name");
      var nm = el("span", "nm", name);
      var btn = el("button", "copy", "скопировать");
      btn.type = "button";
      btn.title = "Скопировать название";
      btn.addEventListener("click", function () { copyText(name, btn); });
      td2.appendChild(nm);
      if (isNew) td2.appendChild(el("span", "new", "новое!"));
      td2.appendChild(btn);
      if (note) td2.appendChild(el("div", "note", note));
      tr.appendChild(td2);

      var td3 = el("td", "c-item");
      td3.appendChild(el("div", null, item));
      if (mc) td3.appendChild(el("div", "mc", mc));
      tr.appendChild(td3);

      body.appendChild(tr);
    });
    table.appendChild(body);
    sec.appendChild(table);
    root.appendChild(sec);
  });

  counter.textContent = total;

  // никнеймы для тотемов: обычный список внизу страницы, у каждого кнопка «скопировать»
  var totemSec = document.getElementById("totems");
  var totemUl = document.getElementById("totem-list");
  if (totemSec && totemUl && typeof TOTEMS !== "undefined" && TOTEMS.length) {
    TOTEMS.forEach(function (nick) {
      var li = el("li");
      li.appendChild(el("span", "tn", nick));
      var b = el("button", "copy", "скопировать");
      b.type = "button";
      b.title = "Скопировать ник";
      b.addEventListener("click", function () { copyText(nick, b); });
      li.appendChild(b);
      totemUl.appendChild(li);
    });
    totemSec.hidden = false;

    var tli = el("li");
    var ta = el("a", null, "Никнеймы для тотемов");
    ta.href = "#totems";
    tli.appendChild(ta);
    tocList.appendChild(tli);
  }

  if (problems.length) {
    var box = el("pre", "warn", "Ошибки в data.js:\n" + problems.join("\n"));
    box.style.whiteSpace = "pre-wrap";
    box.style.textAlign = "left";
    root.parentNode.insertBefore(box, root);
    if (window.console) console.warn(problems.join("\n"));
  }

  // выпадающее оглавление: закрывать после выбора и при клике мимо
  var menu = document.getElementById("menu");
  tocList.addEventListener("click", function (e) {
    if (e.target.tagName === "A") menu.removeAttribute("open");
  });
  document.addEventListener("click", function (e) {
    if (!menu.contains(e.target)) menu.removeAttribute("open");
  });

  // поиск
  var empty = document.getElementById("nothing");
  search.addEventListener("input", function () {
    var q = search.value.trim().toLowerCase();
    var shown = 0;
    var groups = root.querySelectorAll(".group");
    Array.prototype.forEach.call(groups, function (sec) {
      var rows = sec.querySelectorAll("tbody tr");
      var any = false;
      Array.prototype.forEach.call(rows, function (tr) {
        var ok = !q || tr.getAttribute("data-search").indexOf(q) !== -1;
        tr.hidden = !ok;
        if (ok) { any = true; shown++; }
      });
      sec.hidden = !any;
    });
    empty.hidden = shown !== 0;
  });
})();
