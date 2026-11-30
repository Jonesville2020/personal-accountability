(function exposeHome(root) {
  const CATEGORY_LABELS = {
    pantry: "Pantry / food",
    household: "Household",
    clothing: "Clothing",
  };
  const elements = {
    summary: document.querySelector("#home-summary"),
    inventoryForm: document.querySelector("#inventory-form"),
    inventoryList: document.querySelector("#inventory-list"),
    shoppingForm: document.querySelector("#shopping-form"),
    shoppingList: document.querySelector("#shopping-list"),
    donationForm: document.querySelector("#donation-form"),
    donationList: document.querySelector("#donation-list"),
  };
  let state;
  let save;
  let todayKey;
  let formatDate;

  function makeButton(text, className, action, id, label = text) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    button.dataset.action = action;
    button.dataset.id = id;
    button.setAttribute("aria-label", label);
    return button;
  }

  function makeNode(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function dateDelta(key) {
    if (!key) return null;
    const target = new Date(`${key}T12:00:00`);
    const today = new Date(`${todayKey}T12:00:00`);
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  }

  function isLow(item) {
    return item.minimum > 0 && item.quantity <= item.minimum;
  }

  function isExpiring(item) {
    const days = dateDelta(item.expires);
    return days !== null && days <= 3;
  }

  function renderSummary() {
    const lowCount = state.inventory.filter(isLow).length;
    const expiringCount = state.inventory.filter(isExpiring).length;
    const summaryItems = [
      { value: String(state.inventory.length), label: "items tracked" },
      { value: String(lowCount), label: "to shop for" },
      { value: String(expiringCount), label: "use soon" },
    ];
    elements.summary.replaceChildren();
    for (const item of summaryItems) {
      const card = makeNode("div", "summary-card");
      card.append(makeNode("strong", "summary-value", item.value), makeNode("span", "", item.label));
      elements.summary.append(card);
    }
  }

  function renderInventory() {
    elements.inventoryList.replaceChildren();
    const items = state.inventory.slice().sort((a, b) => {
      const lowOrder = Number(isLow(a)) - Number(isLow(b));
      return lowOrder || a.name.localeCompare(b.name);
    });
    if (items.length === 0) {
      elements.inventoryList.append(makeNode("p", "empty-state", "Nothing tracked yet. Start with a few things you buy often, or clothing you want to keep counted by person and size."));
      return;
    }

    for (const item of items) {
      const card = makeNode("article", `inventory-card${isLow(item) ? " is-low" : ""}${isExpiring(item) ? " is-expiring" : ""}`);
      const top = makeNode("div", "inventory-card-top");
      const details = makeNode("div", "inventory-details");
      details.append(makeNode("h3", "", item.name));
      const meta = [CATEGORY_LABELS[item.category] || "Household"];
      if (item.owner) meta.push(item.owner);
      if (item.size) meta.push(`Size ${item.size}`);
      details.append(makeNode("p", "inventory-meta", meta.join(" · ")));
      const count = makeNode("div", "inventory-count");
      count.append(makeNode("strong", "", `${item.quantity} ${item.unit || "items"}`));
      count.append(makeNode("span", "", `Shop at ${item.minimum} · keep ${item.target}`));
      top.append(details, count);
      card.append(top);

      const status = makeNode("div", "inventory-status");
      if (isLow(item)) status.append(makeNode("span", "inventory-flag low-flag", "Add to shopping list"));
      if (item.expires) {
        const days = dateDelta(item.expires);
        const text = days < 0
          ? `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`
          : days === 0
            ? "Use today"
            : days <= 3
              ? `Use soon · ${days} day${days === 1 ? "" : "s"} left`
              : `Use by ${formatDate(item.expires)}`;
        status.append(makeNode("span", `inventory-flag${days <= 3 ? " expiry-flag" : ""}`, text));
      }
      if (status.childElementCount) card.append(status);

      const actions = makeNode("div", "inventory-actions");
      actions.append(
        makeButton("−", "quantity-button", "change-quantity", item.id, `Use one ${item.name}`),
        makeNode("span", "quantity-caption", "quantity"),
        makeButton("+", "quantity-button", "change-quantity", item.id, `Add one ${item.name}`),
      );
      actions.children[0].dataset.delta = "-1";
      actions.children[2].dataset.delta = "1";
      if (item.quantity > item.target) {
        const surplus = item.quantity - item.target;
        actions.append(makeButton(`Queue ${surplus} to donate`, "secondary-button compact-button", "queue-donation", item.id));
      }
      actions.append(makeButton("Remove", "delete-routine", "remove-inventory", item.id, `Remove ${item.name} from inventory`));
      card.append(actions);
      elements.inventoryList.append(card);
    }
  }

  function renderShopping() {
    elements.shoppingList.replaceChildren();
    const lowItems = state.inventory.filter(isLow).sort((a, b) => a.name.localeCompare(b.name));
    const manualItems = state.shoppingList.slice();

    if (lowItems.length === 0 && manualItems.length === 0) {
      elements.shoppingList.append(makeNode("p", "empty-state", "Nothing to shop for right now. Items will appear here when they reach your chosen minimum."));
      return;
    }

    if (lowItems.length > 0) {
      elements.shoppingList.append(makeNode("h3", "list-subheading", "Running low"));
      for (const item of lowItems) {
        const card = makeNode("article", "shopping-card");
        const details = makeNode("div", "shopping-details");
        details.append(makeNode("h3", "", item.name));
        details.append(makeNode("p", "", `Buy ${Math.max(0, item.target - item.quantity)} to keep ${item.target} ${item.unit || "items"} · ${CATEGORY_LABELS[item.category] || "Household"}`));
        const restock = makeButton("Restock", "secondary-button compact-button", "restock", item.id, `Restock ${item.name} to minimum`);
        card.append(details, restock);
        elements.shoppingList.append(card);
      }
    }

    if (manualItems.length > 0) {
      elements.shoppingList.append(makeNode("h3", "list-subheading", "One-off list"));
      for (const item of manualItems) {
        const card = makeNode("article", "shopping-card");
        const details = makeNode("div", "shopping-details");
        details.append(makeNode("h3", "", item.name));
        details.append(makeNode("p", "", `Added ${formatDate(item.addedAt)}`));
        const bought = makeButton("Got it", "primary-button compact-button", "remove-shopping", item.id, `Mark ${item.name} as purchased`);
        card.append(details, bought);
        elements.shoppingList.append(card);
      }
    }
  }

  function renderDonations() {
    elements.donationList.replaceChildren();
    if (state.donationPile.length === 0) {
      elements.donationList.append(makeNode("p", "empty-state", "Your donation pile is empty. When you spot extras, add them here so they make it out the door."));
      return;
    }

    for (const item of state.donationPile) {
      const card = makeNode("article", "donation-card");
      const details = makeNode("div", "donation-details");
      details.append(makeNode("h3", "", item.name));
      const meta = [item.quantity ? `${item.quantity} ${item.unit || "items"}` : item.details].filter(Boolean);
      if (item.owner) meta.push(item.owner);
      if (item.size) meta.push(`Size ${item.size}`);
      details.append(makeNode("p", "", meta.join(" · ") || "Ready to donate"));
      const actions = makeNode("div", "donation-actions");
      actions.append(
        makeButton("Donated", "primary-button compact-button", "confirm-donation", item.id, `Confirm donated: ${item.name}`),
        makeButton("Remove", "delete-routine", "remove-donation", item.id, `Remove ${item.name} from donation pile`),
      );
      card.append(details, actions);
      elements.donationList.append(card);
    }
  }

  function render() {
    renderSummary();
    renderInventory();
    renderShopping();
    renderDonations();
  }

  elements.inventoryForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(elements.inventoryForm);
    const name = String(data.get("name") || "").trim();
    if (!name) return;
    state.inventory.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name,
      category: String(data.get("category") || "pantry"),
      owner: String(data.get("owner") || "").trim(),
      size: String(data.get("size") || "").trim(),
      quantity: Math.max(0, Number(data.get("quantity")) || 0),
      unit: String(data.get("unit") || "items").trim() || "items",
      minimum: Math.max(0, Number(data.get("minimum")) || 0),
      target: Math.max(Number(data.get("minimum")) || 0, Number(data.get("target")) || 0),
      expires: String(data.get("expires") || ""),
    });
    save();
    elements.inventoryForm.reset();
    elements.inventoryForm.elements.quantity.value = "0";
    elements.inventoryForm.elements.minimum.value = "1";
    elements.inventoryForm.elements.target.value = "3";
    elements.inventoryForm.elements.unit.value = "items";
    render();
  });

  elements.shoppingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = String(new FormData(elements.shoppingForm).get("name") || "").trim();
    if (!name) return;
    state.shoppingList.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name,
      addedAt: todayKey,
    });
    save();
    elements.shoppingForm.reset();
    render();
  });

  elements.donationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(elements.donationForm);
    const name = String(data.get("name") || "").trim();
    if (!name) return;
    state.donationPile.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name,
      details: String(data.get("details") || "").trim(),
      owner: String(data.get("owner") || "").trim(),
      addedAt: todayKey,
    });
    save();
    elements.donationForm.reset();
    render();
  });

  elements.inventoryList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const item = state.inventory.find((candidate) => candidate.id === button.dataset.id);
    if (!item) return;

    if (button.dataset.action === "change-quantity") {
      item.quantity = Math.max(0, item.quantity + Number(button.dataset.delta));
    } else if (button.dataset.action === "remove-inventory") {
      state.inventory = state.inventory.filter((candidate) => candidate.id !== item.id);
      state.donationPile = state.donationPile.filter((candidate) => candidate.inventoryItemId !== item.id);
    } else if (button.dataset.action === "queue-donation") {
      const quantity = Math.max(0, item.quantity - item.target);
      if (quantity > 0) {
        state.donationPile.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          inventoryItemId: item.id,
          name: item.name,
          quantity,
          unit: item.unit,
          owner: item.owner,
          size: item.size,
          addedAt: todayKey,
        });
      }
    }
    save();
    render();
  });

  elements.shoppingList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    if (button.dataset.action === "restock") {
      const item = state.inventory.find((candidate) => candidate.id === button.dataset.id);
      if (item) item.quantity = Math.max(item.quantity, item.target);
    } else if (button.dataset.action === "remove-shopping") {
      state.shoppingList = state.shoppingList.filter((item) => item.id !== button.dataset.id);
    }
    save();
    render();
  });

  elements.donationList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const item = state.donationPile.find((candidate) => candidate.id === button.dataset.id);
    if (!item) return;
    if (button.dataset.action === "confirm-donation" && item.inventoryItemId) {
      const inventoryItem = state.inventory.find((candidate) => candidate.id === item.inventoryItemId);
      if (inventoryItem) inventoryItem.quantity = Math.max(0, inventoryItem.quantity - item.quantity);
    }
    state.donationPile = state.donationPile.filter((candidate) => candidate.id !== item.id);
    save();
    render();
  });

  for (const tab of document.querySelectorAll(".home-tab")) {
    tab.addEventListener("click", () => {
      for (const other of document.querySelectorAll(".home-tab")) {
        const selected = other === tab;
        other.classList.toggle("is-active", selected);
        if (selected) other.setAttribute("aria-current", "page");
        else other.removeAttribute("aria-current");
      }
      for (const panel of document.querySelectorAll(".home-panel")) {
        panel.hidden = panel.id !== `${tab.dataset.homeView}-panel`;
      }
    });
  }

  root.SteadyDaysHome = {
    initialize(nextState, saveState, currentDateKey, dateFormatter) {
      state = nextState;
      state.inventory = state.inventory.map((item) => ({
        ...item,
        target: Number.isFinite(item.target) ? item.target : Math.max(item.minimum || 0, (item.minimum || 0) + 2),
      }));
      save = saveState;
      todayKey = currentDateKey;
      formatDate = dateFormatter;
      render();
      save();
    },
    render,
  };
}(window));
