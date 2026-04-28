// === ANDREA Preview Report — JS-driven ===
console.log("=== prevIni2019.js loaded ===");

// === Row price cache (n -> price). Source of truth for totals. ===
var rowPriceCache = {};

// === Pagination ===
var ROWS_PER_PAGE = 8;
var PAGE_HEIGHT_MM = 297;
var PAGE_PADDING_TOP_MM = 8;
var PAGE_PADDING_BOTTOM_MM = 8;
var PAGE_BUFFER_MM = 3;

// === Configuration: Order header fields ===
// Add/remove entries here to control the info-table on page 1.
// `key` is the path in jsonPrev.TESTA (dot-separated). `format` optional callback.
var HEADER_FIELDS = [
	{ label: "Каталог",          getValue: function(t){ return percorso || ""; } },
	{ label: "Заказ",             getValue: function(t){ return joinNonEmpty([xmlText(t.NUMERO), xmlText(t._RIFHOST)], "/") + (xmlText(t._COUNT) ? "  (" + xmlText(t._COUNT) + ")" : ""); } },
	{ label: "Дата",              getValue: function(t){ return xmlText(t.DATA); } },
	{ label: "Дата доставки",     getValue: function(t){ return xmlText(t.XDATAC); } },
	{ label: "Код клиента",       getValue: function(t){ return joinNonEmpty([xmlText(t.CODCLITESTA), xmlText(t.CLI_1)], " - "); } },
	{ label: "Пользователь",      getValue: function(t){ return joinNonEmpty([userName, userEmail], "/"); } },
	{ label: "Ссылка на заказ",   getValue: function(t){ return xmlText(t.RIF); } },
	{ label: "Варианты",          getValue: function(t){ return xmlText(t.VARTESTATA); } },
	{ label: "Примечания",        getValue: function(t){ return xmlText(t.NOTEX); } }
];

// === Variant labels ===
var varLabels = {
	"mk1":"Корпус", "zs1":"Задняя стенка", "tkr1":"Кромка",
	"fast1":"Крепёж", "fas1":"Фасад", "frez":"Фрезеровка",
	"hng1":"Петли", "bagv":"Багет верхний", "bagv1":"Багет верхний (доп.)",
	"bagb":"Багет нижний", "bagbc":"Багет цвет",
	"glass1":"Стекло", "man1":"Ручка", "man2r":"Ручка (тип)",
	"brd1":"Борд", "brd2t":"Борд (торец)", "brd3cr":"Борд (цвет)",
	"stn1":"Столешница", "stnt":"Столешница (тип)", "stnkr":"Столешница (кромка)",
	"otb1":"Отбойник", "otb2":"Отбойник (доп.)",
	"bal1":"Балюстрада", "bal2":"Балюстрада (доп.)",
	"mens1":"Менсола", "sink":"Мойка", "tap1":"Смеситель", "disp":"Диспенсер",
	"zoc1":"Цоколь", "noga1":"Ножка",
	"clc":"Коллекция", "tkrp":"Тип", "namepoz":"Наименование"
};

// Variants we want to display in the row (whitelist)
var VARIANT_VISIBLE = { mk1:1, fas1:1, frez:1, hng1:1, glass1:1, man1:1 };

// === XML → object ===
function xmlToObj(node) {
	var obj = {};
	if (node.attributes && node.attributes.length > 0) {
		for (var a = 0; a < node.attributes.length; a++) {
			obj["@" + node.attributes[a].name] = node.attributes[a].value;
		}
	}
	var children = node.childNodes;
	for (var c = 0; c < children.length; c++) {
		var child = children[c];
		if (child.nodeType === 3) {
			var txt = child.nodeValue.replace(/^\s+|\s+$/g, "");
			if (txt) {
				if (children.length === 1) return txt;
				obj["#text"] = txt;
			}
		} else if (child.nodeType === 1) {
			var name = child.nodeName.toUpperCase();
			var val = xmlToObj(child);
			if (obj[name] !== undefined) {
				if (!(obj[name] instanceof Array)) obj[name] = [obj[name]];
				obj[name].push(val);
			} else {
				obj[name] = val;
			}
		}
	}
	return obj;
}

var jsonPrev = null;
var TESTA = {};
var RIGHE_LIST = [];

(function parseInput() {
	console.log("=== PREV_ANDREA DATA ===");
	if (typeof XML_FILE === "undefined" || !XML_FILE || XML_FILE.length === 0) {
		console.log("XML_FILE empty or not defined");
		return;
	}
	try {
		var clean = XML_FILE.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
		var parser = new DOMParser();
		var xmlDoc = parser.parseFromString(clean, "text/xml");
		var err = xmlDoc.getElementsByTagName("parsererror");
		if (err.length > 0) {
			console.log("XML parse error: " + err[0].textContent);
			return;
		}
		jsonPrev = xmlToObj(xmlDoc.documentElement);
		console.log(jsonPrev);
		TESTA = jsonPrev.TESTA || {};
		RIGHE_LIST = collectRighe(jsonPrev.RIGHE);
		console.log("RIGHE_LIST:", RIGHE_LIST);
	} catch(e) {
		console.log("Parse error: " + e.message);
	}
})();

function collectRighe(righe) {
	var list = [];
	if (!righe) return list;
	for (var key in righe) {
		if (key.indexOf("RIGA") !== 0) continue;
		var idx = parseInt(key.replace("RIGA", ""), 10);
		if (isNaN(idx)) continue;
		var item = righe[key];
		if (!item) continue;
		item.__idx = idx;
		list.push(item);
	}
	list.sort(function(a, b){ return a.__idx - b.__idx; });
	return list;
}

// === Helpers ===
function xmlText(node) {
	if (node === undefined || node === null) return "";
	if (typeof node === "string") return node;
	if (typeof node === "object") {
		if (typeof node["#text"] === "string") return node["#text"];
		return "";
	}
	return String(node);
}

function joinNonEmpty(parts, sep) {
	var out = [];
	for (var i = 0; i < parts.length; i++) {
		var p = parts[i];
		if (p !== undefined && p !== null && String(p).length > 0) out.push(p);
	}
	return out.join(sep);
}

function escapeHtml(s) {
	if (s === undefined || s === null) return "";
	return String(s)
		.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function asNumber(s) {
	if (s === undefined || s === null) return 0;
	var t = (typeof s === "object") ? xmlText(s) : String(s);
	var v = parseFloat(t.replace(",", "."));
	return isNaN(v) ? 0 : v;
}

function formatMoney(n) {
	return Number(n).toFixed(2).replace(".", ",");
}

function parseVariants(raw) {
	if (!raw) return { html: "", namepoz: "" };
	var parts = String(raw).split("~%~");
	var rows = [];
	var namepoz = "";
	for (var i = 0; i < parts.length; i++) {
		var part = parts[i].replace(/^\s+|\s+$/g, "");
		if (!part) continue;
		var idx = part.indexOf("-");
		if (idx < 0) continue;
		var key = part.substring(0, idx).toLowerCase();
		var val = part.substring(idx + 1).replace(/^\s+|\s+$/g, "");
		if (!val || val.toLowerCase() === "отсутствует") continue;
		// FAS1 cleanup: "МДФ_ЛДСП...___..." → "ЛДСП..."
		if (key === "fas1") {
			var triplePos = val.indexOf("___");
			if (triplePos > 0) val = val.substring(0, triplePos);
			var usPos = val.indexOf("_");
			if (usPos > 0) val = val.substring(usPos + 1);
		}
		if (key === "namepoz") {
			namepoz = val;
			continue;
		}
		if (!VARIANT_VISIBLE[key]) continue;
		var label = varLabels[key] || key.toUpperCase();
		rows.push('<tr><td class="varLabel">' + escapeHtml(label) + '</td><td class="varValue">' + escapeHtml(val) + '</td></tr>');
	}
	var html = rows.length ? '<table class="varTable">' + rows.join("") + '</table>' : "";
	return { html: html, namepoz: namepoz };
}

// === Render ===
function renderReport() {
	var container = document.getElementById("report_container");
	if (!container) { console.log("ERROR: #report_container not found"); return; }

	var html = "";
	html += renderPage1();
	html += renderImageGalleryPage();
	html += renderExtraImagePages();
	html += renderTablePage();
	html += '<div class="hideMe" id="serverIPHolder">' + escapeHtml(serverIP) + '</div>';

	container.innerHTML = html;

	// Bind extra-image toggles
	bindGalleryToggles();
	// Bind action bar buttons
	bindActionBar();
	// Initialize totals
	calcolaTotale();

	// Re-paginate based on actual rendered heights once images load
	whenImagesReady(function(){
		dynamicPaginate();
	});
}

function whenImagesReady(callback) {
	var imgs = document.querySelectorAll(".dataTable img, .heroImage img, .headBanner img");
	var pending = imgs.length;
	if (pending === 0) { callback(); return; }
	function done() { pending--; if (pending === 0) callback(); }
	for (var i = 0; i < imgs.length; i++) {
		var im = imgs[i];
		if (im.complete && im.naturalWidth > 0) { done(); }
		else {
			im.addEventListener("load", done);
			im.addEventListener("error", done);
		}
	}
	// Safety timeout
	setTimeout(function(){ if (pending > 0) { pending = 0; callback(); } }, 4000);
}

function dynamicPaginate() {
	var $existingPages = $(".page[id^=dataPage]");
	if ($existingPages.length === 0) return;

	// Pixels per mm (CSS px @ 96dpi)
	var mmToPx = 96 / 25.4;
	var availPx = (PAGE_HEIGHT_MM - PAGE_PADDING_TOP_MM - PAGE_PADDING_BOTTOM_MM - PAGE_BUFFER_MM) * mmToPx;

	// Measure first thead and tfoot
	var lastIdx = $existingPages.length - 1;
	var $firstTable = $existingPages.eq(0).find(".dataTable");
	var theadEl = $firstTable.find("thead").get(0);
	var theadH = theadEl ? theadEl.offsetHeight : 0;

	var $lastTable = $existingPages.eq(lastIdx).find(".dataTable");
	var tfootEl = $lastTable.find("tfoot").get(0);
	var tfootH = tfootEl ? tfootEl.offsetHeight : 0;

	var $actionBar = $existingPages.eq(lastIdx).find(".actionBar");
	var actionBarH = $actionBar.length ? $actionBar.outerHeight(true) : 0;

	var availForRowsRegular = availPx - theadH;
	var availForRowsLast = availPx - theadH - tfootH - actionBarH;

	// Get all rows in order with their heights
	var $allRows = $existingPages.find(".dataRow");
	if ($allRows.length === 0) return;
	var rows = [];
	$allRows.each(function(){
		rows.push({ el: this, h: this.offsetHeight });
	});

	// Group rows into pages — assume all are "regular" first, then re-check last page
	var groups = [];
	var cur = [];
	var curH = 0;
	for (var i = 0; i < rows.length; i++) {
		var r = rows[i];
		if (curH + r.h > availForRowsRegular && cur.length > 0) {
			groups.push(cur);
			cur = [];
			curH = 0;
		}
		cur.push(r);
		curH += r.h;
	}
	if (cur.length > 0) groups.push(cur);

	// Adjust last page if tfoot+actionBar don't fit
	if (groups.length > 0) {
		var lastGroup = groups[groups.length - 1];
		var lastH = 0;
		for (var j = 0; j < lastGroup.length; j++) lastH += lastGroup[j].h;
		while (lastGroup.length > 1 && lastH > availForRowsLast) {
			var moved = lastGroup.shift();
			lastH -= moved.h;
			if (groups.length >= 2) {
				groups[groups.length - 2].push(moved);
			} else {
				groups.unshift([moved]);
			}
		}
	}

	// Capture template fragments
	var theadHtml = theadEl ? theadEl.outerHTML : "";
	var tfootHtml = tfootEl ? tfootEl.outerHTML : "";
	var actionBarHtml = $actionBar.length ? $actionBar.get(0).outerHTML : "";

	// Build new HTML
	var newHtml = "";
	for (var p = 0; p < groups.length; p++) {
		var isLast = (p === groups.length - 1);
		newHtml += '<div class="page" id="dataPage' + p + '">';
		newHtml += '<table class="dataTable">';
		newHtml += theadHtml;
		newHtml += '<tbody' + (p === 0 ? ' id="dataBody"' : '') + '>';
		for (var k = 0; k < groups[p].length; k++) {
			newHtml += groups[p][k].el.outerHTML;
		}
		newHtml += '</tbody>';
		if (isLast && tfootHtml) newHtml += tfootHtml;
		newHtml += '</table>';
		if (isLast && actionBarHtml) newHtml += actionBarHtml;
		newHtml += '</div>';
	}

	// Replace
	$existingPages.eq(0).before(newHtml);
	$existingPages.remove();

	// Re-bind action bar (inline onclick lost during DOM rebuild)
	bindActionBar();
	// Re-calculate total after DOM rebuild
	calcolaTotale();
}

// --- Page 1: head + info + project image + footer ---
function renderPage1() {
	var html = '<div class="page" id="page1">';
	html += headBanner();
	html += renderInfoTable();
	html += '<div class="heroImage"><img src="../../' + percorso + '/../_ecadpro/imgPr1.jpg" alt="Проект" onerror="console.log(\'imgPr1 FAIL\');"></div>';
	html += '<div class="pageFooter"><div class="footLeft">+7 (8422) 28-34-04</div><div class="footRight">andrea-mebel.ru</div></div>';
	html += '</div>';
	return html;
}

function headBanner() {
	return '<div class="headBanner"><img src="' + basePath + '/head.jpg" alt="ANDREA"></div>';
}

function renderInfoTable() {
	var html = '<table class="infoTable"><tbody>';
	for (var i = 0; i < HEADER_FIELDS.length; i++) {
		var f = HEADER_FIELDS[i];
		var v = "";
		try { v = f.getValue(TESTA); } catch(e) { v = ""; }
		html += '<tr>';
		html += '<td class="infoLabel">' + escapeHtml(f.label) + '</td>';
		html += '<td class="infoValue">' + escapeHtml(v) + '</td>';
		html += '</tr>';
	}
	html += '</tbody></table>';
	return html;
}

// --- Image gallery (selection UI on screen, imgPr1 already on page 1) ---
function renderImageGalleryPage() {
	var html = '<div class="galleryWrap hideprint">';
	html += '<div class="galleryTitle">Дополнительные изображения для печати</div>';
	html += '<div class="galleryList">';
	html += galleryItem(2, "Перспектива с размерами");
	html += galleryItem(3, "Прозрачный с размерами");
	html += '</div>';
	html += '</div>';
	return html;
}

function galleryItem(n, caption) {
	var src = "../../" + percorso + "/../_ecadpro/imgPr" + n + ".jpg";
	return '<div class="galleryItem" id="galleryItem' + n + '">' +
		'<img src="' + src + '" alt="' + escapeHtml(caption) + '">' +
		'<div class="galleryCaption">' + escapeHtml(caption) + '</div>' +
		'<div class="galleryControls">' +
			'<label class="switch"><input type="checkbox" data-imgn="' + n + '"><span class="slider"></span></label>' +
			'<span class="switchLabel">Печатать</span>' +
		'</div>' +
	'</div>';
}

function bindGalleryToggles() {
	var cbs = document.querySelectorAll(".galleryItem input[type=checkbox]");
	for (var i = 0; i < cbs.length; i++) {
		cbs[i].onchange = function() {
			var n = this.getAttribute("data-imgn");
			var pageEl = document.getElementById("extraImgPage" + n);
			if (!pageEl) return;
			pageEl.className = this.checked ? "page extraImgPage" : "page extraImgPage hideMe";
		};
	}
}

// --- Extra image pages (imgPr2, imgPr3) — hidden by default, shown when toggled on ---
function renderExtraImagePages() {
	var html = "";
	for (var n = 2; n <= 3; n++) {
		html += '<div class="page extraImgPage hideMe" id="extraImgPage' + n + '">';
		html += headBanner();
		html += '<div class="heroImage"><img src="../../' + percorso + '/../_ecadpro/imgPr' + n + '.jpg" alt="Проект"></div>';
		html += '</div>';
	}
	return html;
}

// --- Table pages (split rows into A4 chunks) ---
function renderTablePage() {
	var html = '';
	var total = RIGHE_LIST.length;
	if (total === 0) {
		html += '<div class="page" id="dataPage0">';
		html += renderTableHeader();
		html += '<table class="dataTable"><thead>' + renderTableThead() + '</thead><tbody id="dataBody"></tbody></table>';
		html += renderActionBar();
		html += '</div>';
		return html;
	}
	var pageCount = Math.ceil(total / ROWS_PER_PAGE);
	var globalIdx = 1;
	for (var p = 0; p < pageCount; p++) {
		var start = p * ROWS_PER_PAGE;
		var end = Math.min(start + ROWS_PER_PAGE, total);
		var isLast = (p === pageCount - 1);
		html += '<div class="page" id="dataPage' + p + '">';
		html += '<table class="dataTable">';
		html += '<thead>' + renderTableThead() + '</thead>';
		html += '<tbody' + (p === 0 ? ' id="dataBody"' : '') + '>';
		for (var i = start; i < end; i++) {
			html += renderRow(RIGHE_LIST[i], globalIdx);
			globalIdx++;
		}
		html += '</tbody>';
		if (isLast) {
			html += '<tfoot>';
			html += renderSubtotalRows();
			html += '<tr class="totalRow">' +
				'<td colspan="2">&nbsp;</td>' +
				'<td class="tdTotalLabel">Ваша персональная цена:</td>' +
				'<td class="tdTotalValue" id="totale">0,00</td></tr>';
			html += '</tfoot>';
		}
		html += '</table>';
		if (isLast) html += renderActionBar();
		html += '</div>';
	}
	return html;
}

function renderTableThead() {
	return '<tr class="runningHead"><td colspan="4"><img src="' + basePath + '/head.jpg" alt="ANDREA"></td></tr>' +
		'<tr class="colHeads">' +
			'<td class="thImage">&nbsp;</td>' +
			'<td>Описание</td>' +
			'<td>Кол-во</td>' +
			'<td>Цена</td>' +
		'</tr>';
}

function renderTableHeader() { return ""; }

function renderRow(item, n) {
	var alt = (n % 2 === 1) ? "altA" : "altB";
	var cod = xmlText(item.COD);
	var des = xmlText(item.DES);
	var pz = xmlText(item.PZ) || "1";
	var pr1 = asNumber(item.PR1);
	var pr2 = asNumber(item.PR2);
	var unitPrice = pr1 + pr2;
	var total = asNumber(pz) * unitPrice;
	rowPriceCache[n] = unitPrice;
	var img = xmlText(item.IMG);
	var dimL = xmlText(item.L), dimA = xmlText(item.A), dimP = xmlText(item.P);
	var idunico = xmlText(item.IDUNICO);
	var note = xmlText(item.NOTE);
	var rest = xmlText(item.NOTECONS) || xmlText(item.NOTERIGA);

	var v = parseVariants(note);
	var displayDes = (v.namepoz && v.namepoz.length) ? v.namepoz : des.replace(/ Andrea/g, "");

	var dimText = (dimL || dimA || dimP) ? '<div class="dimLabel">' + escapeHtml(dimL) + 'x' + escapeHtml(dimA) + 'x' + escapeHtml(dimP) + '</div>' : '';
	var imgCell = img ? '<img src="' + escapeHtml(img) + '" alt="">' : '';

	var codDesBlock = '<div class="codDes"><strong id="cod' + n + '">' + escapeHtml(cod) + '</strong>' +
		(displayDes ? ' - <span id="des' + n + '">' + escapeHtml(displayDes) + '</span>' : '') + '</div>';

	var html = '<tr class="dataRow ' + alt + '" id="riga' + n + '" name="' + escapeHtml(idunico) + '" data-rownum="' + n + '">';
	html += '<td class="tdImage">' + imgCell + codDesBlock + dimText + '</td>';
	html += '<td class="tdDes">' +
		v.html +
		(rest ? '<div class="desNote">' + escapeHtml(rest) + '</div>' : '') +
	'</td>';
	html += '<td class="tdQty"><input id="inputqta' + n + '" type="number" maxlength="4" value="' + escapeHtml(pz) + '" onClick="this.select();" onfocusout="Conferma(' + n + ')"></td>';
	html += '<td class="tdPrice"><input id="inputpr' + n + '" type="number" step="0.01" maxlength="9" value="' + unitPrice.toFixed(2) + '" onClick="this.select();" onfocusout="Conferma(' + n + ')"></td>';
	html += '<td class="hideMe"><div id="modriga' + n + '"></div><div id="totr' + n + '">' + formatMoney(total) + '</div></td>';
	html += '</tr>';
	return html;
}

function renderSubtotalRows() {
	var html = "";
	var xiva = asNumber(TESTA.XIVA);
	var xsc1 = asNumber(TESTA.XSC1);
	var xsc2 = asNumber(TESTA.XSC2);
	var xtr  = asNumber(TESTA.XTRASPORTO);
	var xmn  = asNumber(TESTA.XMONTAGGIO);

	if (xsc1 > 0) {
		html += '<tr class="subRow"><td colspan="2">&nbsp;</td>' +
			'<td class="tdSubLabel">Скидка 1 (<span id="xsc1">' + xsc1 + '</span>%)</td>' +
			'<td class="tdSubValue" id="sc1tot">- 0,00</td></tr>';
	}
	if (xsc2 > 0) {
		html += '<tr class="subRow"><td colspan="2">&nbsp;</td>' +
			'<td class="tdSubLabel">Скидка 2 (<span id="xsc2">' + xsc2 + '</span>%)</td>' +
			'<td class="tdSubValue" id="sc2tot">- 0,00</td></tr>';
	}
	if (xtr > 0) {
		html += '<tr class="subRow"><td colspan="2">&nbsp;</td>' +
			'<td class="tdSubLabel">Доставка</td>' +
			'<td class="tdSubValue" id="xtrasp">' + formatMoney(xtr) + '</td></tr>';
	}
	if (xmn > 0) {
		html += '<tr class="subRow"><td colspan="2">&nbsp;</td>' +
			'<td class="tdSubLabel">Монтаж</td>' +
			'<td class="tdSubValue" id="xmon">' + formatMoney(xmn) + '</td></tr>';
	}
	if (xiva > 0) {
		html += '<tr class="subRow"><td colspan="2">&nbsp;</td>' +
			'<td class="tdSubLabel">НДС (<span id="iva">' + xiva + '</span>%)</td>' +
			'<td class="tdSubValue" id="ivatot">0,00</td></tr>';
	}
	return html;
}

function renderActionBar() {
	return '<div class="actionBar hideprint">' +
		'<button class="actionBtn" id="btnAddRow">Добавить строку</button>' +
		'<button class="actionBtn" id="btnReset">Сбросить</button>' +
		'<button class="actionBtn primary" id="btnPDF">PDF</button>' +
		'<button class="actionBtn primary" id="btnExcel">Excel</button>' +
	'</div>';
}

function bindActionBar() {
	var addBtn = document.getElementById("btnAddRow");
	if (addBtn) addBtn.onclick = function(){ addRow(); return false; };
	var resetBtn = document.getElementById("btnReset");
	if (resetBtn) resetBtn.onclick = function(){ ResetSrv(); return false; };
	var pdfBtn = document.getElementById("btnPDF");
	if (pdfBtn) pdfBtn.onclick = function(){ exportPDF(); return false; };
	var excelBtn = document.getElementById("btnExcel");
	if (excelBtn) excelBtn.onclick = function(){ exportExcel(xmlText(TESTA.NUMERO) || ""); return false; };
}

// === Calculations & user actions ===
var nRighe, Tot;

function Conferma(i) {
	CalcTotRiga(i);
	$("#modriga" + i).text("*");
	calcolaTotale();
}

function CalcTotRiga(i) {
	var a = $("#inputqta" + i).val();
	var bRaw = $("#inputpr" + i).val();
	var bNum = asNumber(bRaw);
	rowPriceCache[i] = bNum; // update cache on edit
	var c = (asNumber(a) * bNum).toFixed(2).replace(".", ",");
	$("#totr" + i).text(c);
}

function calcolaTotale() {
	Tot = 0;
	$(".dataRow").each(function(){
		if ($(this).css("display") === "none") return;
		var n = $(this).attr("data-rownum");
		var b = rowPriceCache[n];
		if (b === undefined) {
			var inputEl = document.getElementById("inputpr" + n);
			if (inputEl) {
				var raw = inputEl.value;
				if (!raw) raw = inputEl.getAttribute("value") || "0";
				b = asNumber(raw);
			} else b = 0;
		}
		var qty = 1;
		var qtyEl = document.getElementById("inputqta" + n);
		if (qtyEl) {
			var qraw = qtyEl.value;
			if (!qraw) qraw = qtyEl.getAttribute("value") || "1";
			qty = asNumber(qraw) || 1;
		}
		Tot += b * qty;
	});
	Tot = applyDiscountIva(Tot);
	$("#totale").text(formatMoney(Tot));
}

function applyDiscountIva(x) {
	var sc1 = asNumber($("#xsc1").text());
	var sc2 = asNumber($("#xsc2").text());
	var iva = asNumber($("#iva").text());
	var trasp = asNumber($("#xtrasp").text());
	var mon = asNumber($("#xmon").text());

	if (sc1 > 0) {
		var d1 = x * sc1 / 100;
		x -= d1;
		$("#sc1tot").text("- " + formatMoney(d1));
	}
	if (sc2 > 0) {
		var d2 = x * sc2 / 100;
		x -= d2;
		$("#sc2tot").text("- " + formatMoney(d2));
	}
	if (iva > 0) {
		var i1 = x * iva / 100;
		x += i1;
		$("#ivatot").text(formatMoney(i1));
	}
	if (trasp > 0) {
		x += trasp;
		$("#xtrasp").text(formatMoney(trasp));
	}
	if (mon > 0) {
		x += mon;
		$("#xmon").text(formatMoney(mon));
	}
	return x;
}

function removeRow(row) {
	if (confirm("Удалить строку?") === true) {
		$("#riga" + row).css("display", "none");
		$("#modriga" + row).text("");
	}
	calcolaTotale();
}

function addRow() {
	var n = $(".dataRow").length + 1;
	var alt = (n % 2 === 1) ? "altA" : "altB";
	var html = '<tr class="dataRow ' + alt + '" id="riga' + n + '" name="manuale" data-rownum="' + n + '">' +
		'<td class="tdImage"><textarea id="inputdes' + n + '" rows="3" placeholder="Наименование"></textarea></td>' +
		'<td class="tdDes"><textarea id="inputnotes' + n + '" class="manualNote" rows="3" placeholder="Примечание"></textarea></td>' +
		'<td class="tdQty"><input id="inputqta' + n + '" type="number" maxlength="4" value="1" onClick="this.select();" onfocusout="Conferma(' + n + ')"></td>' +
		'<td class="tdPrice"><input id="inputpr' + n + '" type="number" step="0.01" maxlength="9" value="0" onClick="this.select();" onfocusout="Conferma(' + n + ')"></td>' +
		'<td class="hideMe"><div id="modriga' + n + '"></div><div id="totr' + n + '">0,00</div></td>' +
	'</tr>';
	// Append to the last data page tbody (so new rows appear after all existing ones)
	var $tbodies = $(".page[id^=dataPage] tbody");
	var $lastTbody = $tbodies.length ? $tbodies.eq($tbodies.length - 1) : $("#dataBody");
	$lastTbody.append(html);
	$("#inputdes" + n).focus();
}

function SalvaSrv(utente, catalogo, ordine) {
	var dati = "";
	var AppUrl = $("#serverIPHolder").text() + "gPrev.aspx";
	$(".dataRow").each(function(){
		var n = $(this).attr("data-rownum");
		if ($("#modriga" + n).text() !== "*") return;
		var idBox, CodArt, Des;
		if ($(this).attr("name") === "manuale") {
			idBox = -n;
			CodArt = "ITEM" + n;
			Des = $("#inputdes" + n).val();
		} else {
			idBox = $(this).attr("name");
			CodArt = $("#cod" + n).text();
			Des = $("#des" + n).text();
		}
		var Qta = $("#inputqta" + n).val();
		var Pr = $("#inputpr" + n).val();
		dati += "\r\n" + idBox + "\t" + CodArt + "\t" + Des + "\t" + Qta + "\t " + Pr + "\t *,importo=";
	});
	$.ajax({
		type: "POST",
		url: AppUrl,
		data: { utente: utente, catalogo: catalogo, operazione: "SALVA", ordine: ordine, dati: dati },
		success: function(data) {
			if (data == 1) alert("OK!"); else alert("Error saving!");
		},
		error: function(jqXHR, textStatus, errorThrown) {
			console.log("POST error:", textStatus, errorThrown, "status:", jqXHR.status);
		}
	});
}

function ResetSrv() {
	if (!confirm("Сбросить все изменения и пересоздать отчёт?")) return;
	rowPriceCache = {};
	renderReport();
}

function exportPDF() { window.print(); }

// === Excel export (preserved from old version, adapted to new DOM) ===
function getImgForExcel(img) {
	var src = img.src || "";
	if (!src) return "";
	if (src.indexOf("file:///") === 0) src = src.substring(8).replace(/\//g, "\\");
	else if (src.indexOf("file://") === 0) src = src.substring(7).replace(/\//g, "\\");
	try { src = decodeURIComponent(src); } catch(e) {}
	return src;
}

function exportExcel(orderNum) {
	try {
		var headerHtml = "";
		$(".infoTable tbody tr").each(function(){
			var lbl = $.trim($(this).find(".infoLabel").text());
			var val = $.trim($(this).find(".infoValue").text());
			headerHtml += '<tr><td colspan="2" style="font-weight:bold;padding:3px 8px;border:1px solid #999;">' + lbl + '</td>' +
				'<td colspan="3" style="padding:3px 8px;border:1px solid #999;">' + val + '</td></tr>';
		});

		var thBase = 'background:#EAEAEA;color:#333;font-weight:bold;padding:6px 10px;border:1px solid #999;text-align:center;';
		var dataHtml = '<tr>' +
			'<td style="' + thBase + '">Изображение</td>' +
			'<td style="' + thBase + '">Описание</td>' +
			'<td style="' + thBase + '">Кол-во</td>' +
			'<td style="' + thBase + '">Цена</td>' +
			'<td style="' + thBase + '">Итог</td></tr>';

		$(".dataRow").each(function(){
			if ($(this).css("display") === "none") return;
			var n = $(this).attr("data-rownum");
			var imgCell = "";
			var rowImg = $(this).find("td.tdImage img")[0];
			if (rowImg && rowImg.complete && rowImg.naturalWidth > 0) {
				var s = getImgForExcel(rowImg);
				if (s) {
					var natW = rowImg.naturalWidth || 1, natH = rowImg.naturalHeight || 1;
					var imgH = Math.round(130 * natH / natW);
					imgCell = '<img src="' + s + '" width="130" height="' + imgH + '">';
				}
			}
			var dim = $.trim($(this).find(".dimLabel").text());
			var cod = $("#cod" + n).text();
			var des = $("#des" + n).text();
			var desManual = $("#inputdes" + n).val() || "";
			var description = cod ? ("<b>" + cod + "</b> - " + des) : desManual;
			var varHtml = "";
			var varTable = $(this).find(".varTable");
			if (varTable.length) {
				varHtml = '<br><table border="1" cellpadding="2" style="font-size:10px;border-collapse:collapse;">';
				varTable.find("tr").each(function(){
					varHtml += '<tr>';
					$(this).find("td").each(function(ci){
						var st = ci === 0 ? 'style="font-weight:bold;color:#555;padding:2px 6px;"' : 'style="padding:2px 6px;"';
						varHtml += '<td ' + st + '>' + $(this).text() + '</td>';
					});
					varHtml += '</tr>';
				});
				varHtml += '</table>';
			}
			var qta = $("#inputqta" + n).val();
			var pr  = $("#inputpr" + n).val();
			var tot = $("#totr" + n).text();
			var tdS = 'style="padding:6px 8px;border:1px solid #ccc;vertical-align:top;"';
			dataHtml += '<tr>' +
				'<td ' + tdS + ' align="center">' + imgCell + (dim ? '<br><small>' + dim + '</small>' : '') + '</td>' +
				'<td ' + tdS + ' align="left">' + description + varHtml + '</td>' +
				'<td ' + tdS + ' align="center">' + qta + '</td>' +
				'<td ' + tdS + ' align="center">' + pr + '</td>' +
				'<td ' + tdS + ' align="center">' + tot + '</td></tr>';
		});

		var totale = $("#totale").text() || "";
		dataHtml += '<tr><td colspan="3"></td>' +
			'<td style="font-weight:bold;padding:6px 8px;border:1px solid #ccc;text-align:right;">Ваша персональная цена:</td>' +
			'<td style="font-weight:bold;padding:6px 8px;border:1px solid #ccc;text-align:center;">' + totale + '</td></tr>';

		var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">' +
			'<head><meta charset="utf-8">' +
			'<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>' +
			'<x:Name>Preventivo</x:Name><x:WorksheetOptions><x:DisplayGridlines/>' +
			'</x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->' +
			'</head><body><table border="0" cellpadding="4" style="font-family:Arial,sans-serif;font-size:12px;">' +
			headerHtml + '<tr><td colspan="5">&nbsp;</td></tr>' + dataHtml +
			'</table></body></html>';

		var fileName = "preventivo_" + (orderNum || "export") + ".xls";
		if (typeof Blob !== "undefined") {
			var blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" });
			if (window.navigator && window.navigator.msSaveOrOpenBlob) {
				window.navigator.msSaveOrOpenBlob(blob, fileName);
			} else if (typeof URL !== "undefined" && URL.createObjectURL) {
				var link = document.createElement("a");
				link.href = URL.createObjectURL(blob);
				link.download = fileName;
				link.style.display = "none";
				document.body.appendChild(link);
				link.click();
				setTimeout(function(){ document.body.removeChild(link); }, 100);
			} else {
				var w = window.open("", "_blank");
				w.document.write(html); w.document.close();
			}
		} else {
			var w2 = window.open("", "_blank");
			w2.document.write(html); w2.document.close();
		}
	} catch(e) {
		console.log("exportExcel ERROR:", e.message, e);
		alert("Export error: " + e.message);
	}
}

// === Run ===
renderReport();
