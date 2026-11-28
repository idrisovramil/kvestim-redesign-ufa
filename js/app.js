(function () {
  "use strict";

  const DATA = window.KVESTIM_DATA;
  if (!DATA) {
    throw new Error("KVESTIM_DATA is missing.");
  }

  const params = new URLSearchParams(window.location.search);

  const state = {
    activeFilter: "all",
    step: 1,
    ownerDemo: params.get("demo") === "1",
    submitted: false,
    briefCode: "KV-201",
    selection: {
      format: DATA.configurator.formats[0],
      scale: DATA.configurator.scales[1],
      venue: DATA.configurator.venues[0],
      dateHint: DATA.configurator.dateHints[0].label,
      channel: "Telegram",
      name: "",
      phone: ""
    }
  };

  const els = {
    bentoGrid: document.getElementById("directions-grid"),
    filterTabs: document.querySelectorAll("[data-filter]"),

    stepCounter: document.getElementById("config-step-counter"),
    stepFill: document.getElementById("config-step-fill"),
    configBody: document.getElementById("config-body"),

    briefFormat: document.getElementById("brief-format"),
    briefScale: document.getElementById("brief-scale"),
    briefVenue: document.getElementById("brief-venue"),
    briefDate: document.getElementById("brief-date"),
    briefReference: document.getElementById("brief-reference"),

    modal: document.getElementById("program-modal"),
    modalTitle: document.getElementById("modal-title"),
    modalTag: document.getElementById("modal-tag"),
    modalNote: document.getElementById("modal-note"),
    modalList: document.getElementById("modal-program-list"),
    modalClose: document.getElementById("modal-close-btn"),
    modalChooseBtn: document.getElementById("modal-choose-btn"),

    burgerBtn: document.getElementById("burger-btn"),
    drawer: document.getElementById("mobile-drawer"),
    drawerClose: document.getElementById("drawer-close-btn"),

    ownerFooterToggle: document.getElementById("owner-preview-toggle")
  };

  let modalActiveFormatId = null;

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function extractDigits(str) {
    return String(str || "").replace(/\D/g, "");
  }

  function formatRuPhone(raw) {
    let digits = extractDigits(raw);
    if (!digits) return "";
    if (digits[0] === "8") {
      digits = "7" + digits.slice(1);
    } else if (digits[0] === "9") {
      digits = "7" + digits;
    } else if (digits[0] !== "7") {
      digits = "7" + digits;
    }
    digits = digits.slice(0, 11);

    let out = "+7";
    if (digits.length > 1) out += " (" + digits.slice(1, 4);
    if (digits.length >= 4) out += ")";
    if (digits.length > 4) out += " " + digits.slice(4, 7);
    if (digits.length > 7) out += "-" + digits.slice(7, 9);
    if (digits.length > 9) out += "-" + digits.slice(9, 11);
    return out;
  }

  function buildDirectionSvg(type) {
    if (type === "teambuilding") {
      return (
        '<div class="direction-svg-panel">' +
        '<span class="eyebrow">Командная схема</span>' +
        '<svg width="116" height="28" viewBox="0 0 116 28" fill="none" aria-hidden="true">' +
        '<circle cx="14" cy="14" r="6" stroke="#c21f13" stroke-width="1.5"/>' +
        '<line x1="20" y1="14" x2="50" y2="14" stroke="#141414" stroke-width="1.5"/>' +
        '<rect x="50" y="7" width="14" height="14" rx="2" stroke="#141414" stroke-width="1.5"/>' +
        '<line x1="64" y1="14" x2="94" y2="14" stroke="#141414" stroke-width="1.5"/>' +
        '<circle cx="102" cy="14" r="6" stroke="#c21f13" stroke-width="1.5"/>' +
        '</svg></div>'
      );
    }
    if (type === "quests") {
      return (
        '<div class="direction-svg-panel">' +
        '<span class="eyebrow">Маршрут и роли</span>' +
        '<svg width="116" height="28" viewBox="0 0 116 28" fill="none" aria-hidden="true">' +
        '<path d="M8 22L36 8L64 18L92 6L108 14" stroke="#141414" stroke-width="1.5"/>' +
        '<circle cx="36" cy="8" r="3" fill="#c21f13"/>' +
        '<circle cx="64" cy="18" r="3" fill="#141414"/>' +
        '<circle cx="108" cy="14" r="3" fill="#c21f13"/>' +
        '</svg></div>'
      );
    }
    if (type === "weddings") {
      return (
        '<div class="direction-svg-panel">' +
        '<span class="eyebrow">Свадебный тайминг</span>' +
        '<svg width="96" height="28" viewBox="0 0 96 28" fill="none" aria-hidden="true">' +
        '<circle cx="40" cy="14" r="9" stroke="#141414" stroke-width="1.5"/>' +
        '<circle cx="56" cy="14" r="9" stroke="#c21f13" stroke-width="1.5"/>' +
        '</svg></div>'
      );
    }
    return (
      '<div class="direction-svg-panel">' +
      '<span class="eyebrow">Возрастные группы: 2–18+</span>' +
      '<svg width="88" height="28" viewBox="0 0 88 28" fill="none" aria-hidden="true">' +
      '<rect x="6" y="14" width="12" height="10" stroke="#141414" stroke-width="1.5"/>' +
      '<rect x="26" y="9" width="12" height="15" stroke="#141414" stroke-width="1.5"/>' +
      '<rect x="46" y="4" width="12" height="20" stroke="#c21f13" stroke-width="1.5"/>' +
      '<rect x="66" y="10" width="12" height="14" stroke="#141414" stroke-width="1.5"/>' +
      '</svg></div>'
    );
  }

  function renderDirections() {
    const filtered = DATA.directions.filter(function (dir) {
      if (state.activeFilter === "all") return true;
      return (
        dir.category === state.activeFilter ||
        (Array.isArray(dir.alsoMatches) && dir.alsoMatches.indexOf(state.activeFilter) !== -1)
      );
    });

    els.bentoGrid.innerHTML = "";

    filtered.forEach(function (dir) {
      const card = document.createElement("article");
      const layoutClass =
        dir.layout === "wide" && state.activeFilter === "all"
          ? "direction-card direction-card--wide"
          : dir.layout === "half" || state.activeFilter !== "all"
          ? "direction-card direction-card--half"
          : "direction-card";
      card.className = layoutClass;

      const previewPrograms = dir.programs.slice(0, 4);
      const programsHtml = previewPrograms
        .map(function (p) {
          return (
            '<li class="program-list__item">' +
            '<span class="program-list__name">' + escapeHtml(p.name) + "</span>" +
            '<span class="program-list__val tabular-nums">' + escapeHtml(p.price) + "</span>" +
            "</li>"
          );
        })
        .join("");

      const contentHtml =
        '<div class="direction-card__content">' +
        "<div>" +
        '<div class="direction-card__top">' +
        '<span class="direction-tag">' + escapeHtml(dir.tag) + "</span>" +
        '<span class="direction-price tabular-nums">' + escapeHtml(dir.priceSummary) + "</span>" +
        "</div>" +
        '<h3 class="direction-card__title">' + escapeHtml(dir.title) + "</h3>" +
        '<p class="direction-card__desc">' + escapeHtml(dir.shortDesc) + "</p>" +
        (!dir.image && dir.svgType ? '<div style="margin-top:14px;">' + buildDirectionSvg(dir.svgType) + "</div>" : "") +
        '<ul class="program-list">' + programsHtml + "</ul>" +
        "</div>" +
        '<div class="direction-card__actions">' +
        '<button type="button" class="btn btn--secondary btn--sm" data-open-modal="' + escapeHtml(dir.id) + '">Все программы (' + dir.programs.length + ")</button>" +
        '<button type="button" class="btn btn--primary btn--sm" data-pick-format="' + escapeHtml(dir.id) + '">Выбрать для расчета</button>' +
        "</div>" +
        "</div>";

      if (dir.image) {
        const mediaHtml =
          '<div class="direction-card__media">' +
          '<img src="' + escapeHtml(dir.image) + '" alt="' + escapeHtml(dir.imageAlt) + '" width="1015" height="673" loading="lazy" />' +
          "</div>";
        card.innerHTML = mediaHtml + contentHtml;
      } else {
        card.innerHTML = contentHtml;
      }

      els.bentoGrid.appendChild(card);
    });
  }

  function updateBriefCard() {
    els.briefFormat.textContent = state.selection.format.label;
    els.briefScale.textContent = state.selection.scale.label;
    els.briefVenue.textContent = state.selection.venue.label;
    els.briefDate.textContent = state.selection.dateHint;
    els.briefReference.textContent =
      "Ориентир на сайте kvestim.ru: " + state.selection.format.priceHint + ". Итоговую смету формируем по составу и площадке.";
  }

  function jumpToFormatInConfigurator(formatId) {
    const found = DATA.configurator.formats.find(function (f) {
      return f.id === formatId;
    });
    if (found) {
      state.selection.format = found;
      state.submitted = false;
      state.step = 2;
      renderConfigurator();
      updateBriefCard();
    }
    const target = document.getElementById("configurator");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }

  function renderOwnerTelegramPreview() {
    if (!state.ownerDemo) return "";
    const msg = [
      "Заявка #" + state.briefCode + " • Квестим (Уфа)",
      "Формат: " + state.selection.format.label,
      "Масштаб: " + state.selection.scale.label,
      "Площадка: " + state.selection.venue.label,
      "Ориентир по дате: " + state.selection.dateHint,
      "Контакт: " + state.selection.name + " (" + state.selection.channel + ")",
      "Телефон: " + state.selection.phone
    ].join("\n");

    return (
      '<div class="owner-preview">' +
      '<span class="eyebrow eyebrow--accent">Превью заявки для владельца</span>' +
      '<div style="font-size:14px; font-weight:600; margin-top:4px;">В таком структурированном виде запрос приходит менеджеру в Telegram:</div>' +
      '<div class="owner-preview__code tabular-nums">' + escapeHtml(msg) + "</div>" +
      "</div>"
    );
  }

  function renderConfigurator() {
    updateBriefCard();

    if (state.submitted) {
      els.stepCounter.textContent = "Готово";
      els.stepFill.style.width = "100%";
      els.configBody.innerHTML =
        '<div style="padding-top:20px;">' +
        '<span class="eyebrow eyebrow--accent">Запрос зафиксирован</span>' +
        '<h3 class="step-heading">Бриф #' + escapeHtml(state.briefCode) + " принят</h3>" +
        '<p class="step-sub" style="margin-top:10px;">Ваш запрос собран: формат «' +
        escapeHtml(state.selection.format.label) +
        "», масштаб «" +
        escapeHtml(state.selection.scale.label) +
        "», площадка «" +
        escapeHtml(state.selection.venue.label) +
        "». Подготовим точный расчет и подборку сценариев в " +
        escapeHtml(state.selection.channel) +
        ".</p>" +
        renderOwnerTelegramPreview() +
        '<div class="step-nav">' +
        '<button type="button" class="btn btn--secondary" id="config-reset-btn">Собрать еще один запрос</button>' +
        '<a class="btn btn--primary" href="' + DATA.brand.phoneHref + '">Позвонить сейчас</a>' +
        "</div>" +
        "</div>";

      document.getElementById("config-reset-btn").addEventListener("click", function () {
        state.submitted = false;
        state.step = 1;
        renderConfigurator();
      });
      return;
    }

    const padded = "0" + state.step + " / 04";
    els.stepCounter.textContent = padded;
    els.stepFill.style.width = (state.step * 25) + "%";

    if (state.step === 1) {
      const btns = DATA.configurator.formats
        .map(function (item) {
          const active = state.selection.format.id === item.id ? " is-selected" : "";
          return (
            '<button type="button" class="choice-btn' + active + '" data-step1-id="' + escapeHtml(item.id) + '">' +
            '<span class="choice-btn__title">' + escapeHtml(item.label) + "</span>" +
            '<span class="choice-btn__meta">' + escapeHtml(item.note) + "</span>" +
            "</button>"
          );
        })
        .join("");

      els.configBody.innerHTML =
        '<h3 class="step-heading">Выберите формат мероприятия</h3>' +
        '<p class="step-sub">Реальные направления агентства «Квестим» в Уфе</p>' +
        '<div class="choice-grid">' + btns + "</div>" +
        '<div class="step-nav">' +
        '<span class="eyebrow">Шаг 1 из 4</span>' +
        '<button type="button" class="btn btn--primary" id="step-next-btn">Далее</button>' +
        "</div>";

      els.configBody.querySelectorAll("[data-step1-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const picked = DATA.configurator.formats.find(function (f) {
            return f.id === btn.getAttribute("data-step1-id");
          });
          if (picked) {
            state.selection.format = picked;
            state.step = 2;
            renderConfigurator();
          }
        });
      });

      document.getElementById("step-next-btn").addEventListener("click", function () {
        state.step = 2;
        renderConfigurator();
      });
      return;
    }

    if (state.step === 2) {
      const btns = DATA.configurator.scales
        .map(function (item) {
          const active = state.selection.scale.id === item.id ? " is-selected" : "";
          return (
            '<button type="button" class="choice-btn' + active + '" data-step2-id="' + escapeHtml(item.id) + '">' +
            '<span class="choice-btn__title">' + escapeHtml(item.label) + "</span>" +
            '<span class="choice-btn__meta">' + escapeHtml(item.note) + "</span>" +
            "</button>"
          );
        })
        .join("");

      els.configBody.innerHTML =
        '<h3 class="step-heading">Укажите ориентировочный масштаб</h3>' +
        '<p class="step-sub">Количество участников влияет на подбор сценария и число ведущих</p>' +
        '<div class="choice-grid">' + btns + "</div>" +
        '<div class="step-nav">' +
        '<button type="button" class="btn btn--secondary" id="step-prev-btn">Назад</button>' +
        '<button type="button" class="btn btn--primary" id="step-next-btn">Далее</button>' +
        "</div>";

      els.configBody.querySelectorAll("[data-step2-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const picked = DATA.configurator.scales.find(function (s) {
            return s.id === btn.getAttribute("data-step2-id");
          });
          if (picked) {
            state.selection.scale = picked;
            state.step = 3;
            renderConfigurator();
          }
        });
      });

      document.getElementById("step-prev-btn").addEventListener("click", function () {
        state.step = 1;
        renderConfigurator();
      });
      document.getElementById("step-next-btn").addEventListener("click", function () {
        state.step = 3;
        renderConfigurator();
      });
      return;
    }

    if (state.step === 3) {
      const btns = DATA.configurator.venues
        .map(function (item) {
          const active = state.selection.venue.id === item.id ? " is-selected" : "";
          return (
            '<button type="button" class="choice-btn' + active + '" data-step3-id="' + escapeHtml(item.id) + '">' +
            '<span class="choice-btn__title">' + escapeHtml(item.label) + "</span>" +
            '<span class="choice-btn__meta">' + escapeHtml(item.note) + "</span>" +
            "</button>"
          );
        })
        .join("");

      els.configBody.innerHTML =
        '<h3 class="step-heading">Площадка в Уфе</h3>' +
        '<p class="step-sub">Квесты, игры и шоу проводятся в офисе, школе, зале или на природе</p>' +
        '<div class="choice-grid">' + btns + "</div>" +
        '<div class="step-nav">' +
        '<button type="button" class="btn btn--secondary" id="step-prev-btn">Назад</button>' +
        '<button type="button" class="btn btn--primary" id="step-next-btn">Далее</button>' +
        "</div>";

      els.configBody.querySelectorAll("[data-step3-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const picked = DATA.configurator.venues.find(function (v) {
            return v.id === btn.getAttribute("data-step3-id");
          });
          if (picked) {
            state.selection.venue = picked;
            state.step = 4;
            renderConfigurator();
          }
        });
      });

      document.getElementById("step-prev-btn").addEventListener("click", function () {
        state.step = 2;
        renderConfigurator();
      });
      document.getElementById("step-next-btn").addEventListener("click", function () {
        state.step = 4;
        renderConfigurator();
      });
      return;
    }

    // Step 4: Date hint + Messenger + Contact Form
    const dateBtns = DATA.configurator.dateHints
      .map(function (d) {
        const active = state.selection.dateHint === d.label ? " is-selected" : "";
        return (
          '<button type="button" class="choice-btn' + active + '" data-date-label="' + escapeHtml(d.label) + '">' +
          '<span class="choice-btn__title">' + escapeHtml(d.label) + "</span>" +
          "</button>"
        );
      })
      .join("");

    const channels = ["Telegram", "WhatsApp", "Телефон"]
      .map(function (ch) {
        const active = state.selection.channel === ch ? " is-active" : "";
        return (
          '<button type="button" class="channel-pill' + active + '" data-channel="' + ch + '">' + ch + "</button>"
        );
      })
      .join("");

    els.configBody.innerHTML =
      '<h3 class="step-heading">Ориентир по дате и контакт</h3>' +
      '<p class="step-sub">Подготовим точный расчет и подборку сценариев под ваш запрос</p>' +
      '<div class="choice-grid" style="margin-top:16px;">' + dateBtns + "</div>" +
      '<form id="brief-submit-form" class="form-stack" novalidate>' +
      "<div>" +
      '<span class="field-label">Куда направить подборку и расчет</span>' +
      '<div class="channel-pills" id="channel-group">' + channels + "</div>" +
      "</div>" +
      "<div>" +
      '<label class="field-label" for="client-name-input">Имя или организация</label>' +
      '<input id="client-name-input" name="name" type="text" class="field-input" autocomplete="name" placeholder="Например: Алина, 5Б класс…" value="' + escapeHtml(state.selection.name) + '" required />' +
      "</div>" +
      "<div>" +
      '<label class="field-label" for="client-phone-input">Телефон</label>' +
      '<input id="client-phone-input" name="phone" type="tel" inputmode="tel" class="field-input tabular-nums" autocomplete="tel" placeholder="+7 (9__) ___-__-__…" value="' + escapeHtml(state.selection.phone) + '" required />' +
      "</div>" +
      '<div id="brief-form-error" class="form-error" hidden aria-live="polite"></div>' +
      '<div class="step-nav" style="margin-top:8px;">' +
      '<button type="button" class="btn btn--secondary" id="step-prev-btn">Назад</button>' +
      '<button type="submit" class="btn btn--primary">Получить расчет и подборку</button>' +
      "</div>" +
      "</form>";

    els.configBody.querySelectorAll("[data-date-label]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selection.dateHint = btn.getAttribute("data-date-label");
        els.configBody.querySelectorAll("[data-date-label]").forEach(function (b) {
          b.classList.remove("is-selected");
        });
        btn.classList.add("is-selected");
        updateBriefCard();
      });
    });

    els.configBody.querySelectorAll("[data-channel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selection.channel = btn.getAttribute("data-channel");
        els.configBody.querySelectorAll("[data-channel]").forEach(function (b) {
          b.classList.remove("is-active");
        });
        btn.classList.add("is-active");
      });
    });

    const nameInput = document.getElementById("client-name-input");
    const phoneInput = document.getElementById("client-phone-input");
    const errBox = document.getElementById("brief-form-error");

    nameInput.addEventListener("input", function () {
      state.selection.name = nameInput.value;
    });

    phoneInput.addEventListener("input", function () {
      phoneInput.value = formatRuPhone(phoneInput.value);
      state.selection.phone = phoneInput.value;
    });

    document.getElementById("step-prev-btn").addEventListener("click", function () {
      state.step = 3;
      renderConfigurator();
    });

    document.getElementById("brief-submit-form").addEventListener("submit", function (e) {
      e.preventDefault();
      errBox.hidden = true;
      const cleanName = nameInput.value.trim();
      const digits = extractDigits(phoneInput.value);

      if (cleanName.length < 2) {
        errBox.textContent = "Укажите ваше имя или название класса / компании.";
        errBox.hidden = false;
        nameInput.focus();
        return;
      }

      if (digits.length < 11) {
        errBox.textContent = "Введите полный номер телефона РФ в формате +7 (9__) ___-__-__.";
        errBox.hidden = false;
        phoneInput.focus();
        return;
      }

      state.selection.name = cleanName;
      state.selection.phone = formatRuPhone(phoneInput.value);
      state.briefCode = "KV-" + Math.floor(201 + Math.random() * 690);
      state.submitted = true;
      renderConfigurator();
    });
  }

  function openDirectionModal(dirId) {
    const dir = DATA.directions.find(function (d) {
      return d.id === dirId;
    });
    if (!dir) return;

    modalActiveFormatId = dir.id;
    els.modalTag.textContent = dir.tag;
    els.modalTitle.textContent = dir.title;
    els.modalNote.textContent = dir.modalNote || dir.shortDesc;

    els.modalList.innerHTML = dir.programs
      .map(function (p) {
        const desc = p.desc
          ? '<div style="font-size:13px; color:#5c5a55; margin-top:2px;">' + escapeHtml(p.desc) + "</div>"
          : "";
        return (
          '<li class="program-list__item" style="padding:11px 0;">' +
          '<div style="min-width:0;">' +
          '<div class="program-list__name">' + escapeHtml(p.name) + "</div>" +
          desc +
          "</div>" +
          '<span class="program-list__val tabular-nums" style="color:#141414; font-weight:600;">' + escapeHtml(p.price) + "</span>" +
          "</li>"
        );
      })
      .join("");

    els.modal.hidden = false;
    els.modalClose.focus();
  }

  function closeModal() {
    els.modal.hidden = true;
  }

  function syncOwnerFooterToggle() {
    if (state.ownerDemo) {
      els.ownerFooterToggle.classList.add("is-active");
      els.ownerFooterToggle.textContent = "Превью заявки для владельца: ВКЛ";
    } else {
      els.ownerFooterToggle.classList.remove("is-active");
      els.ownerFooterToggle.textContent = "Превью заявки для владельца";
    }
    if (state.submitted) {
      renderConfigurator();
    }
  }

  function initScrollReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  // Filter tab listeners
  els.filterTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      state.activeFilter = tab.getAttribute("data-filter");
      els.filterTabs.forEach(function (t) {
        const isCurrent = t === tab;
        t.classList.toggle("is-active", isCurrent);
        t.setAttribute("aria-selected", isCurrent ? "true" : "false");
      });
      renderDirections();
    });
  });

  // Delegated clicks on direction cards
  els.bentoGrid.addEventListener("click", function (e) {
    const modalBtn = e.target.closest("[data-open-modal]");
    if (modalBtn) {
      openDirectionModal(modalBtn.getAttribute("data-open-modal"));
      return;
    }
    const pickBtn = e.target.closest("[data-pick-format]");
    if (pickBtn) {
      jumpToFormatInConfigurator(pickBtn.getAttribute("data-pick-format"));
    }
  });

  // Modal events
  els.modalClose.addEventListener("click", closeModal);
  els.modal.addEventListener("click", function (e) {
    if (e.target === els.modal) closeModal();
  });
  els.modalChooseBtn.addEventListener("click", function () {
    const targetId = modalActiveFormatId;
    closeModal();
    if (targetId) jumpToFormatInConfigurator(targetId);
  });

  // Mobile drawer events
  els.burgerBtn.addEventListener("click", function () {
    els.drawer.hidden = false;
    els.burgerBtn.setAttribute("aria-expanded", "true");
    els.drawerClose.focus();
  });

  function closeDrawer() {
    els.drawer.hidden = true;
    els.burgerBtn.setAttribute("aria-expanded", "false");
  }

  els.drawerClose.addEventListener("click", closeDrawer);
  els.drawer.addEventListener("click", function (e) {
    if (e.target === els.drawer || e.target.closest("a")) {
      closeDrawer();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (!els.modal.hidden) closeModal();
      if (!els.drawer.hidden) closeDrawer();
    }
  });

  els.ownerFooterToggle.addEventListener("click", function () {
    state.ownerDemo = !state.ownerDemo;
    syncOwnerFooterToggle();
  });

  // Initial Render
  renderDirections();
  renderConfigurator();
  syncOwnerFooterToggle();
  initScrollReveal();
})();
