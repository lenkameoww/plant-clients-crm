// ==========================================
// 1. ЭЛЕМЕНТЫ СТРАНИЦЫ
// ==========================================
const modalOverlay = document.getElementById("modal-overlay");
const btnOpenModal = document.getElementById("btn-open-modal");
const btnCloseModal = document.getElementById("btn-close-modal");
const form = document.getElementById("customer-form");
const container = document.getElementById("customers-container");
const summaryInfo = document.getElementById("summary-info");
const modalTitle = document.getElementById("modal-title");
const editIdInput = document.getElementById("edit-id");
const btnDeleteOrder = document.getElementById("btn-delete-order"); 

const filterBtns = document.querySelectorAll(".filter-btn");
const filterPaid = document.getElementById("filter-paid");
const filterUnpaid = document.getElementById("filter-unpaid"); 
const filterMemo = document.getElementById("filter-memo");
const filterDeliveryUnpaid = document.getElementById("filter-delivery-unpaid"); 
const filterDate = document.getElementById("filter-date");
const btnResetDate = document.getElementById("btn-reset-date");
const searchInput = document.getElementById("search-input");

const radioType = document.getElementsByName("delivery-type");
const blockPickup = document.getElementById("block-pickup");
const blockDelivery = document.getElementById("block-delivery");
const selectStatusPickup = document.getElementById("select-status-pickup");
const selectStatusDelivery = document.getElementById("select-status-delivery");

const plantList = document.getElementById("plant-list");
const calcTotal = document.getElementById("calc-total");
const calcDiscount = document.getElementById("calc-discount");
const discountText = document.getElementById("discount-text");
const plantWrapper = document.querySelector(".plant-table-wrapper");

// ==========================================
// 2. БАЗА ДАННЫХ (ТЕПЕРЬ НА СЕРВЕРЕ) И ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ==========================================
const API_URL = "http://localhost:3000/api/customers";

let customers = [];
let currentFilterStatus = "all";

// Загрузка всех заказов с сервера
const loadCustomers = async () => {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("Ошибка сервера");
    customers = await response.json();
    renderCustomers();
  } catch (error) {
    console.error(error);
    alert("Не удалось загрузить данные с сервера. Проверьте, запущен ли сервер (node server.js).");
  }
};

// Превращает "2026-12-11T15:30" в "11 декабря, 15:30"
const formatDateTime = (dateTimeStr, showTime = false) => {
  if (!dateTimeStr) return "Не указана";
  const parts = dateTimeStr.split('T');
  const datePart = parts[0];
  const timePart = parts[1];
  
  if (!datePart) return "Не указана";
  const [year, month, day] = datePart.split('-');
  const months = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  const mStr = months[parseInt(month, 10) - 1];
  
  if (showTime && timePart) {
    return `${parseInt(day, 10)} ${mStr}, ${timePart}`;
  }
  return `${parseInt(day, 10)} ${mStr}`;
};

// ==========================================
// 3. ЛОГИКА РАБОТЫ С РАСТЕНИЯМИ В ФОРМЕ
// ==========================================
const updatePlantNumbers = () => {
  const rows = plantList.querySelectorAll("tr");
  rows.forEach((row, index) => {
    const numCell = row.querySelector(".row-number");
    if (numCell) numCell.textContent = index + 1;
  });
};

const addPlantRow = (name = "", price = "", count = 1, scroll = false) => {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="row-number" style="text-align: center; color: #888; font-size: 13px;"></td>
    <td><input type="text" class="plant-name" placeholder="Название" value="${name}"></td>
    <td><input type="number" class="plant-count" placeholder="1" min="1" value="${count}"></td>
    <td><input type="number" class="plant-price" placeholder="0" min="0" value="${price}"></td>
    <td><button type="button" class="btn-remove-plant" title="Удалить">✖</button></td>
  `;
  
  plantList.appendChild(tr);
  updatePlantNumbers(); 

  if (scroll) {
    plantWrapper.scrollTop = plantWrapper.scrollHeight;
  }

  const nameInput = tr.querySelector(".plant-name");
  const countInput = tr.querySelector(".plant-count");
  const priceInput = tr.querySelector(".plant-price");

  countInput.addEventListener("input", calculateTotal);
  priceInput.addEventListener("input", calculateTotal);
  
  tr.querySelector(".btn-remove-plant").addEventListener("click", () => {
    tr.remove();
    updatePlantNumbers(); 
    calculateTotal();
    ensureEmptyRow(false); 
  });

  const onInput = () => {
    if (tr === plantList.lastElementChild) {
      ensureEmptyRow(true); 
    }
  };
  nameInput.addEventListener("input", onInput);
  priceInput.addEventListener("input", onInput);
  countInput.addEventListener("input", onInput);

  [nameInput, countInput, priceInput].forEach((input, index, arr) => {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (index < arr.length - 1) {
          arr[index + 1].focus();
        } else {
          if (tr.nextElementSibling) {
            tr.nextElementSibling.querySelector(".plant-name").focus();
            tr.nextElementSibling.scrollIntoView({ block: 'nearest' }); 
          }
        }
      }
    });
  });

  calculateTotal();
};

const ensureEmptyRow = (scroll = false) => {
  const rows = Array.from(plantList.querySelectorAll("tr"));
  if (rows.length === 0) {
    addPlantRow("", "", 1, scroll);
    return;
  }
  
  const lastRow = rows[rows.length - 1];
  const nameVal = lastRow.querySelector(".plant-name").value.trim();
  const priceVal = lastRow.querySelector(".plant-price").value.trim();
  const countVal = lastRow.querySelector(".plant-count").value;

  if (nameVal !== "" || priceVal !== "" || Number(countVal) > 1) {
    addPlantRow("", "", 1, scroll);
  }
};

const calculateTotal = () => {
  const rows = document.querySelectorAll("#plant-list tr");
  let subtotal = 0;
  let totalItems = 0;
  
  rows.forEach(row => {
    const price = Number(row.querySelector(".plant-price").value) || 0;
    const count = Number(row.querySelector(".plant-count").value) || 1;
    subtotal += price * count;
    totalItems += count;
  });

  let discount = totalItems >= 2 ? subtotal * 0.10 : 0;
  let total = subtotal - discount;

  calcTotal.textContent = Math.round(total);
  
  if (discount > 0) {
    calcDiscount.textContent = Math.round(discount);
    discountText.style.display = "block";
  } else {
    discountText.style.display = "none";
  }
};

// ==========================================
// 4. МОДАЛЬНОЕ ОКНО
// ==========================================
const openModal = (isEdit = false) => {
  modalOverlay.classList.remove("hidden");
  if (!isEdit) {
    modalTitle.textContent = "Новый покупатель";
    editIdInput.value = "";
    btnDeleteOrder.classList.add("hidden");
    form.reset();
    plantList.innerHTML = "";
    
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById("input-created").value = now.toISOString().slice(0, 16);
    radioType[0].checked = true;
    toggleDeliveryType("pickup");

    ensureEmptyRow(false); 
  }
};

const closeModal = () => modalOverlay.classList.add("hidden");

btnOpenModal.addEventListener("click", () => openModal(false));
btnCloseModal.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => { if (e.target === modalOverlay) closeModal(); });

const toggleDeliveryType = (type) => {
  if (type === "pickup") {
    blockPickup.classList.remove("hidden");
    blockDelivery.classList.add("hidden");
    selectStatusPickup.classList.remove("hidden");
    selectStatusDelivery.classList.add("hidden");
  } else {
    blockPickup.classList.add("hidden");
    blockDelivery.classList.remove("hidden");
    selectStatusPickup.classList.add("hidden");
    selectStatusDelivery.classList.remove("hidden");
  }
};
radioType.forEach(radio => radio.addEventListener("change", (e) => toggleDeliveryType(e.target.value)));

// ==========================================
// 5. СОХРАНЕНИЕ И УДАЛЕНИЕ ЗАКАЗА (ЧЕРЕЗ СЕРВЕР)
// ==========================================
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const plantsArray = [];
  document.querySelectorAll("#plant-list tr").forEach(row => {
    const name = row.querySelector(".plant-name").value.trim();
    const price = Number(row.querySelector(".plant-price").value);
    const count = Number(row.querySelector(".plant-count").value);
    if (name && price > 0) plantsArray.push({ name, price, count }); 
  });

  if (plantsArray.length === 0) {
    alert("Добавьте хотя бы одно растение в заказ!");
    return;
  }

  const subtotal = plantsArray.reduce((sum, p) => sum + (p.price * p.count), 0);
  const totalItems = plantsArray.reduce((sum, p) => sum + p.count, 0);
  const discount = totalItems >= 2 ? subtotal * 0.10 : 0;
  const finalAmount = Math.round(subtotal - discount);

  const type = document.querySelector('input[name="delivery-type"]:checked').value;
  
  const customerData = {
    nickname: document.getElementById("input-nickname").value.trim(),
    plants: plantsArray,
    amount: finalAmount,
    createdAt: document.getElementById("input-created").value,
    type: type,
    status: type === "pickup" ? selectStatusPickup.value : selectStatusDelivery.value,
    isPaid: document.getElementById("input-paid").checked,
    isMemoOffered: document.getElementById("input-memo").checked,
  };

  if (type === "pickup") {
    customerData.pickupDate = document.getElementById("input-pickup-date").value;
    customerData.scheduledDate = customerData.pickupDate; 
  } else {
    customerData.fullname = document.getElementById("input-fullname").value.trim();
    customerData.phone = document.getElementById("input-phone").value.trim();
    customerData.pvz = document.getElementById("input-pvz").value.trim();
    customerData.company = document.getElementById("input-company").value;
    customerData.deliveryPayment = document.getElementById("input-delivery-payment").value;
    customerData.deliveryCost = Number(document.getElementById("input-delivery-cost").value) || 0;
    customerData.deliveryDate = document.getElementById("input-delivery-date").value;
    customerData.scheduledDate = customerData.deliveryDate;
  }

  const editId = editIdInput.value;

  try {
    if (editId) {
      await fetch(`${API_URL}/${editId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customerData)
      });
    } else {
      await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customerData)
      });
    }
    closeModal();
    await loadCustomers();
  } catch (error) {
    console.error(error);
    alert("Не удалось сохранить заказ. Проверьте соединение с сервером.");
  }
});

btnDeleteOrder.addEventListener("click", async () => {
  const id = editIdInput.value;
  if (!id) return;
  if (confirm("Вы уверены, что хотите удалить этот заказ?")) {
    try {
      await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      closeModal();
      await loadCustomers();
    } catch (error) {
      console.error(error);
      alert("Не удалось удалить заказ.");
    }
  }
});

// ==========================================
// 6. ОТРИСОВКА ТАБЛИЦЫ И ФИЛЬТРАЦИЯ
// ==========================================
const renderCustomers = () => {
  container.innerHTML = "";
  
  const totalAmount = customers.reduce((sum, c) => sum + c.amount, 0);
  summaryInfo.textContent = `Клиентов: ${customers.length} | Сумма: ${totalAmount} ₽`;

  const query = searchInput.value.toLowerCase().trim();

  const filtered = customers.filter(customer => {
    const matchStatus = currentFilterStatus === "all" || customer.status === currentFilterStatus;
    const matchPaid = !filterPaid.checked || customer.isPaid === true;
    const matchUnpaid = !filterUnpaid.checked || customer.isPaid === false; 
    const matchMemo = !filterMemo.checked || !customer.isMemoOffered;

    let matchDeliveryUnpaid = true;
    if (filterDeliveryUnpaid.checked) {
      matchDeliveryUnpaid = (customer.type === "delivery" && 
                            (!customer.deliveryPayment || customer.deliveryPayment === "Не оплачено"));
    }

    const matchDate = !filterDate.value || (customer.scheduledDate && customer.scheduledDate.startsWith(filterDate.value));

    let plantsString = Array.isArray(customer.plants) 
      ? customer.plants.map(p => p.name).join(" ").toLowerCase() 
      : "";
    const matchQuery = !query || 
      customer.nickname.toLowerCase().includes(query) ||
      plantsString.includes(query) ||
      (customer.fullname && customer.fullname.toLowerCase().includes(query)) ||
      String(customer.amount).includes(query);

    return matchStatus && matchPaid && matchUnpaid && matchMemo && matchDeliveryUnpaid && matchDate && matchQuery; 
  });

  document.getElementById("empty-message").classList.toggle("hidden", filtered.length > 0);
  document.querySelector(".orders-table").classList.toggle("hidden", filtered.length === 0);

  filtered.forEach(customer => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-id", customer.id); 

    let plantsHTML = Array.isArray(customer.plants) 
      ? customer.plants.map((p, index) => `${index + 1}. ${p.name} <span style="color:#888; font-size:12px;">(${p.count || 1} шт)</span> - ${p.price}₽`).join("<br>") 
      : customer.plants;

    let deliveryHTML = "";
    if (customer.type === "pickup") {
      deliveryHTML = `<strong>Самовывоз:</strong><br>${formatDateTime(customer.pickupDate, true)}`;
    } else {
      const company = customer.company || "Отправка (не заполнено)";
      const name = customer.fullname || "-";
      const phone = customer.phone || "-";
      const pvz = customer.pvz || "-";
      const delPay = customer.deliveryPayment || "Не оплачено";
      const delCost = customer.deliveryCost ? ` (${customer.deliveryCost} ₽)` : "";
      
      deliveryHTML = `
        <strong>${company}</strong><br>
        ${name}<br>
        ${phone}<br>
        ${pvz}<br>
        <span style="color: ${delPay === 'Оплачено' ? '#2e7d32' : '#888'}; font-size: 11px;">
          Доставка: ${delPay}${delCost}
        </span>
      `;
    }

    let transferDate = customer.type === "pickup" 
      ? formatDateTime(customer.pickupDate, true) 
      : formatDateTime(customer.deliveryDate, false);

    const paymentBadge = customer.isPaid 
      ? '<span class="payment-badge paid">Оплачен</span>' 
      : '<span class="payment-badge unpaid">Не оплачен</span>';

    tr.innerHTML = `
      <td><strong>${customer.nickname}</strong></td>
      <td style="font-size: 13px;">${plantsHTML}</td>
      <td style="font-weight: bold; color: #2e7d32;">${customer.amount} ₽</td>
      <td><span class="status-badge">${customer.status}</span></td>
      <td>${paymentBadge}</td>
      <td style="font-size: 12px; line-height: 1.4;">${deliveryHTML}</td>
      <td style="font-size: 13px; font-weight: bold;">${transferDate}</td>
    `;
    container.appendChild(tr);
  });
};

// ==========================================
// 7. ОБРАБОТКА СОБЫТИЙ (ФИЛЬТРЫ, ПОИСК, РЕДАКТИРОВАНИЕ)
// ==========================================
filterBtns.forEach(btn => {
  btn.addEventListener("click", (e) => {
    filterBtns.forEach(b => b.classList.remove("active"));
    e.target.classList.add("active");
    currentFilterStatus = e.target.getAttribute("data-filter");
    renderCustomers();
  });
});

filterPaid.addEventListener("change", (e) => {
  if (e.target.checked) filterUnpaid.checked = false;
  renderCustomers();
});

filterUnpaid.addEventListener("change", (e) => {
  if (e.target.checked) filterPaid.checked = false;
  renderCustomers();
});

filterMemo.addEventListener("change", renderCustomers);
filterDeliveryUnpaid.addEventListener("change", renderCustomers);
filterDate.addEventListener("change", renderCustomers);
btnResetDate.addEventListener("click", () => { filterDate.value = ""; renderCustomers(); });
searchInput.addEventListener("input", renderCustomers);

const openEdit = (id) => {
  const customer = customers.find(c => c.id === id);
  if (!customer) return;

  openModal(true);
  modalTitle.textContent = "Редактировать заказ";
  editIdInput.value = customer.id;
  btnDeleteOrder.classList.remove("hidden"); 
  
  document.getElementById("input-nickname").value = customer.nickname;
  document.getElementById("input-created").value = customer.createdAt || "";
  document.getElementById("input-paid").checked = customer.isPaid;
  document.getElementById("input-memo").checked = customer.isMemoOffered || false;

  if (customer.type === "pickup") {
    radioType[0].checked = true;
    toggleDeliveryType("pickup");
    document.getElementById("input-pickup-date").value = customer.pickupDate ? customer.pickupDate.slice(0, 16) : "";
    selectStatusPickup.value = customer.status;
  } else {
    radioType[1].checked = true;
    toggleDeliveryType("delivery");
    document.getElementById("input-fullname").value = customer.fullname || "";
    document.getElementById("input-phone").value = customer.phone || "";
    document.getElementById("input-pvz").value = customer.pvz || "";
    document.getElementById("input-company").value = customer.company || "";
    document.getElementById("input-delivery-payment").value = customer.deliveryPayment || "Не оплачено";
    document.getElementById("input-delivery-cost").value = customer.deliveryCost || 0;
    document.getElementById("input-delivery-date").value = customer.deliveryDate ? customer.deliveryDate.slice(0, 10) : "";
    selectStatusDelivery.value = customer.status;
  }

  plantList.innerHTML = "";
  if (Array.isArray(customer.plants)) {
    customer.plants.forEach(p => addPlantRow(p.name, p.price, p.count || 1, false)); 
  }
  ensureEmptyRow(false); 
};

container.addEventListener("click", (e) => {
  const tr = e.target.closest("tr");
  if (tr) {
    const id = tr.getAttribute("data-id");
    openEdit(id);
  }
});

// Стартовая загрузка данных с сервера
loadCustomers();