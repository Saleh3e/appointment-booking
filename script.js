// ===== البيانات =====
const courses = [
  { id: 1, name: "برمجة صفحات الويب" },
  { id: 2, name: "قواعد البيانات" },
  { id: 3, name: "تحليل وتصميم النظم" }
];

const lecturers = [
  { id: 1, name: "د. أحمد علي", courses: [1, 3], days: ["2027-01-10", "2027-01-11"] },
  { id: 2, name: "د. سارة محمود", courses: [1, 2], days: ["2027-01-12", "2027-01-13"] },
  { id: 3, name: "د. محمد حسن", courses: [2, 3], days: ["2027-01-10", "2027-01-14"] }
];

// إعدادات الدوام (قابلة للتعديل)
const settings = {
  start: "08:00",
  end: "15:00",
  breakStart: "11:00",
  breakEnd: "12:00",
  duration: 20
};

const STORAGE_KEY = "bookings";

// الاختيارات الحالية
let step = 1;
let choice = { course: null, lecturer: null, day: null, slot: null };

const title = document.getElementById("title");
const pathText = document.getElementById("path");
const options = document.getElementById("options");
const booking = document.getElementById("booking");
const slotsBox = document.getElementById("slots");
const form = document.getElementById("form");
const back = document.getElementById("back");
const success = document.getElementById("success");

// ===== التخزين المحلي =====
function getBookings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function saveBooking(newBooking) {
  const bookings = getBookings();
  bookings.push(newBooking);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function isBooked(day, time) {
  return getBookings().some(function (b) {
    return b.lecturerId === choice.lecturer.id && b.day === day && b.time === time;
  });
}

// ===== توليد الفترات =====
function toMinutes(time) {
  const parts = time.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function toTime(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return h + ":" + m;
}

function generateSlots() {
  const slots = [];
  const breakStart = toMinutes(settings.breakStart);
  const breakEnd = toMinutes(settings.breakEnd);
  let current = toMinutes(settings.start);
  let breakAdded = false;

  while (current + settings.duration <= toMinutes(settings.end)) {
    const next = current + settings.duration;
    // إذا الفترة تتقاطع مع الاستراحة ننتقل لنهاية الاستراحة
    if (current < breakEnd && next > breakStart) {
      if (!breakAdded) {
        slots.push({ isBreak: true });
        breakAdded = true;
      }
      current = breakEnd;
      continue;
    }
    slots.push({ time: toTime(current) + " - " + toTime(next) });
    current = next;
  }
  return slots;
}

// ===== العرض =====
function createButton(text, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function goTo(newStep) {
  step = newStep;
  choice.slot = null;
  success.hidden = true;
  render();
}

function render() {
  const titles = ["اختر المساق", "اختر المحاضر", "اختر يوم المناقشة", "اختر الموعد"];
  title.textContent = titles[step - 1];

  document.querySelectorAll("#steps li").forEach(function (li, index) {
    li.classList.toggle("active", index === step - 1);
  });

  const selected = [];
  if (step > 1) selected.push(choice.course.name);
  if (step > 2) selected.push(choice.lecturer.name);
  if (step > 3) selected.push(choice.day);
  pathText.textContent = selected.join("، ");

  options.innerHTML = "";
  booking.hidden = step !== 4;
  back.hidden = step === 1;

  if (step === 1) {
    courses.forEach(function (course) {
      options.appendChild(createButton(course.name, function () {
        choice.course = course;
        goTo(2);
      }));
    });
  } else if (step === 2) {
    const filtered = lecturers.filter(function (l) {
      return l.courses.includes(choice.course.id);
    });
    filtered.forEach(function (lecturer) {
      options.appendChild(createButton(lecturer.name, function () {
        choice.lecturer = lecturer;
        goTo(3);
      }));
    });
  } else if (step === 3) {
    choice.lecturer.days.forEach(function (day) {
      const free = generateSlots().filter(function (s) {
        return !s.isBreak && !isBooked(day, s.time);
      }).length;
      options.appendChild(createButton(day + " (" + free + " فترة متاحة)", function () {
        choice.day = day;
        goTo(4);
      }));
    });
  } else {
    renderSlots();
  }
}

function renderSlots() {
  slotsBox.innerHTML = "";
  form.hidden = choice.slot === null;

  generateSlots().forEach(function (slot) {
    if (slot.isBreak) {
      const div = document.createElement("div");
      div.className = "break";
      div.textContent = "استراحة من " + settings.breakStart + " إلى " + settings.breakEnd;
      slotsBox.appendChild(div);
      return;
    }

    const booked = isBooked(choice.day, slot.time);
    const button = createButton(slot.time, function () {
      choice.slot = slot.time;
      success.hidden = true;
      document.getElementById("selected").textContent = "الموعد المختار: " + slot.time;
      renderSlots();
    });
    button.dir = "ltr";
    button.disabled = booked;
    button.className = "slot " + (booked ? "booked" : "free");
    if (slot.time === choice.slot) button.classList.add("selected");
    slotsBox.appendChild(button);
  });
}

// ===== التحقق من المدخلات =====
const messages = {
  name: "الاسم من 3 إلى 100 حرف، عربي أو إنجليزي بدون أرقام",
  studentId: "الرقم الجامعي 8 أرقام فقط",
  email: "أدخل بريد إلكتروني صحيح، بحد أقصى 100 حرف",
  project: "عنوان المشروع من 5 إلى 100 حرف"
};

function validateField(id) {
  const input = document.getElementById(id);

  // حذف المسافات الزائدة (الرقم الجامعي لا يقبل مسافات أصلاً)
  if (id === "name") input.value = input.value.trim().replace(/\s+/g, " ");
  if (id === "project") input.value = input.value.trim();

  const value = input.value;
  let valid = input.checkValidity(); // خصائص HTML

  // إعادة التحقق بواسطة JavaScript
  if (id === "name") valid = valid && value.length >= 3 && value.length <= 100 && /^[\u0621-\u065Fa-zA-Z ]+$/.test(value);
  if (id === "studentId") valid = valid && /^[0-9]{8}$/.test(value);
  if (id === "email") valid = valid && value.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  if (id === "project") valid = valid && value.length >= 5 && value.length <= 100;

  input.nextElementSibling.textContent = valid ? "" : messages[id];
  return valid;
}

function clearErrors() {
  form.querySelectorAll("small").forEach(function (small) {
    small.textContent = "";
  });
}

// ===== الأحداث =====
form.addEventListener("submit", function (event) {
  event.preventDefault();

  // نتحقق من كل الحقول حتى تظهر كل الأخطاء
  const results = Object.keys(messages).map(validateField);
  if (results.includes(false)) return;

  // منع حجز نفس الفترة مرتين
  if (isBooked(choice.day, choice.slot)) {
    alert("هذه الفترة محجوزة، اختر فترة أخرى");
    choice.slot = null;
    renderSlots();
    return;
  }

  try {
    saveBooking({
      courseId: choice.course.id,
      lecturerId: choice.lecturer.id,
      day: choice.day,
      time: choice.slot,
      name: form.elements.name.value,
      studentId: form.elements.studentId.value,
      email: form.elements.email.value,
      project: form.elements.project.value
    });
  } catch (error) {
    alert("تعذر حفظ الحجز في المتصفح");
    return;
  }

  success.textContent = "تم الحجز بنجاح يوم " + choice.day + " من " + choice.slot.replace(" - ", " إلى ");
  success.hidden = false;
  choice.slot = null;
  form.reset();
  clearErrors();
  renderSlots();
});

back.addEventListener("click", function () {
  form.reset();
  clearErrors();
  goTo(step - 1);
});

render();
