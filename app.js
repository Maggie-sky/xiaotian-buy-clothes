const state = { items: [], filterStyle: "", sort: "time_desc", geo: null, previewList: [], previewIndex: 0, scale: 1, offsetX: 0, offsetY: 0, pointers: {}, db: null }

const els = {}

function initEls() {
  els.imageInput = document.getElementById("imageInput")
  els.brandInput = document.getElementById("brandInput")
  els.styleInput = document.getElementById("styleInput")
  els.priceInput = document.getElementById("priceInput")
  els.locationInput = document.getElementById("locationInput")
  els.notesInput = document.getElementById("notesInput")
  els.addBtn = document.getElementById("addBtn")
  els.locateBtn = document.getElementById("locateBtn")
  els.styleFilter = document.getElementById("styleFilter")
  els.sortSelect = document.getElementById("sortSelect")
  els.cardsContainer = document.getElementById("cardsContainer")
  els.compareBody = document.getElementById("compareBody")
  els.summaryContainer = document.getElementById("summaryContainer")
  els.tabs = document.querySelectorAll(".tab")
  els.listTab = document.getElementById("listTab")
  els.compareTab = document.getElementById("compareTab")
  els.importBtn = document.getElementById("importBtn")
  els.exportBtn = document.getElementById("exportBtn")
  els.importFile = document.getElementById("importFile")
  els.shareSummaryBtn = document.getElementById("shareSummaryBtn")
  els.exportDocxBtn = document.getElementById("exportDocxBtn")
  els.previewBtn = document.getElementById("previewBtn")
  els.previewModal = document.getElementById("previewModal")
  els.previewInfo = document.getElementById("previewInfo")
  els.modalClose = document.getElementById("modalClose")
  els.modalPrev = document.getElementById("modalPrev")
  els.modalNext = document.getElementById("modalNext")
  els.previewStage = document.getElementById("previewStage")
  els.previewImg = document.getElementById("previewImg")
  els.previewIndex = document.getElementById("previewIndex")
  console.log("[Init] DOM Elements initialized")
}

const PLACEHOLDER_IMG = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="%23ffe0f1"/><stop offset="1" stop-color="%23d7f4ff"/></linearGradient></defs><rect x="0" y="0" width="512" height="512" rx="48" fill="url(%23g)"/><g transform="translate(80,80)"><path d="M64 96h224l32 192H96z" fill="%23ffffff" stroke="%23ff6fb5" stroke-width="12" /><circle cx="96" cy="96" r="24" fill="%23ff6fb5"/><circle cx="288" cy="96" r="24" fill="%23ff6fb5"/><text x="176" y="220" text-anchor="middle" font-size="120" font-family="Nunito, sans-serif" font-weight="800" fill="%235b233b">?</text></g></svg>'

function getItemImage(item) {
  const url = (item.images && item.images[0]) || item.image
  return url || PLACEHOLDER_IMG
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("shop-compare", 1)
    req.onupgradeneeded = (e) => {
      const db = req.result
      if (!db.objectStoreNames.contains("items")) {
        db.createObjectStore("items", { keyPath: "id" })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function idbGetAll() {
  return new Promise((resolve, reject) => {
    if (!state.db) return resolve([])
    const tx = state.db.transaction("items", "readonly")
    const store = tx.objectStore("items")
    const req = store.getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

function idbPut(item) {
  return new Promise((resolve, reject) => {
    const tx = state.db.transaction("items", "readwrite")
    const store = tx.objectStore("items")
    const req = store.put(item)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

function idbDelete(id) {
  return new Promise((resolve, reject) => {
    const tx = state.db.transaction("items", "readwrite")
    const store = tx.objectStore("items")
    const req = store.delete(id)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

async function loadItems() {
  if (!state.db) state.db = await openDB()
  const items = await idbGetAll()
  items.forEach(i => {
    if (!i.images) i.images = i.image ? [i.image] : []
  })
  state.items = items.sort((a,b)=>b.time-a.time)
  console.log(`[Load] Loaded ${state.items.length} items from DB`)
}

function readFilesAsDataUrls(files) {
  return Promise.all(Array.from(files).map(file => compressFileToDataURL(file)))
}

async function compressFileToDataURL(file, maxDim = 1600, quality = 0.85) {
  try {
    if ('createImageBitmap' in window) {
      const bmp = await createImageBitmap(file)
      const { width, height } = bmp
      const scale = Math.min(1, maxDim / Math.max(width, height))
      const w = Math.round(width * scale), h = Math.round(height * scale)
      const canvas = document.createElement('canvas')
      canvas.width = w; canvas.height = h
      const ctx = canvas.getContext('2d')
      ctx.drawImage(bmp, 0, 0, w, h)
      const dataUrl = canvas.toDataURL('image/jpeg', quality)
      return { name: file.name, dataUrl }
    }
  } catch {}
  return new Promise(resolve => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale)
      const canvas = document.createElement('canvas')
      canvas.width = w; canvas.height = h
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, w, h)
      const dataUrl = canvas.toDataURL('image/jpeg', quality)
      URL.revokeObjectURL(url)
      resolve({ name: file.name, dataUrl })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      const r = new FileReader()
      r.onload = () => resolve({ name: file.name, dataUrl: r.result })
      r.readAsDataURL(file)
    }
    img.src = url
  })
}

async function addItemsFromForm() {
  if (!els.imageInput) return
  const files = els.imageInput.files
  const brand = els.brandInput ? els.brandInput.value.trim() : ""
  const style = els.styleInput ? els.styleInput.value.trim() : ""
  const price = els.priceInput ? parseFloat(els.priceInput.value) : NaN
  const location = els.locationInput ? els.locationInput.value.trim() : ""
  const notes = els.notesInput ? els.notesInput.value.trim() : ""
  
  if (!files || files.length === 0) return alert("请至少上传一张图片")
  if (!brand) return alert("请填写品牌")
  if (!style) return alert("请填写款式")
  if (isNaN(price)) return alert("请填写有效价格")
  
  if (els.addBtn) {
    els.addBtn.disabled = true
    els.addBtn.textContent = "正在处理..."
  }
  
  try {
    const images = await readFilesAsDataUrls(files)
    const now = Date.now()
    const item = {
      id: `${now}-${Math.random().toString(36).slice(2,8)}`,
      brand, style, price, location, notes,
      images: images.map(x=>x.dataUrl),
      time: now, geo: state.geo
    }
    await idbPut(item)
    await loadItems()
    clearForm()
    renderAll()
    alert("添加成功！确认添加新战袍～")
  } catch (e) {
    alert("添加失败：" + e.message)
  } finally {
    if (els.addBtn) {
      els.addBtn.disabled = false
      els.addBtn.textContent = "确认添加新战袍～"
    }
  }
}

function clearForm() {
  if (els.imageInput) els.imageInput.value = ""
  if (els.brandInput) els.brandInput.value = ""
  if (els.styleInput) els.styleInput.value = ""
  if (els.priceInput) els.priceInput.value = ""
  if (els.locationInput) els.locationInput.value = ""
  if (els.notesInput) els.notesInput.value = ""
}

function setFilterOptions() {
  if (!els.styleFilter) return
  const styles = Array.from(new Set(state.items.map(i => i.style))).sort()
  els.styleFilter.innerHTML = ""
  const optAll = document.createElement("option")
  optAll.value = ""
  optAll.textContent = "全部款式"
  els.styleFilter.appendChild(optAll)
  styles.forEach(s => {
    const o = document.createElement("option")
    o.value = s
    o.textContent = s
    els.styleFilter.appendChild(o)
  })
  els.styleFilter.value = state.filterStyle || ""
}

function getFilteredSortedItems() {
  let items = state.items.slice()
  if (state.filterStyle) items = items.filter(i => i.style === state.filterStyle)
  if (state.sort === "time_desc") items.sort((a,b)=>b.time-a.time)
  if (state.sort === "price_asc") items.sort((a,b)=>a.price-b.price)
  if (state.sort === "price_desc") items.sort((a,b)=>b.price-a.price)
  if (state.sort === "brand_asc") items.sort((a,b)=>String(a.brand||"").localeCompare(String(b.brand||"")))
  if (state.sort === "location_asc") items.sort((a,b)=>String(a.location||"").localeCompare(String(b.location||"")))
  return items
}

function createItemCard(item) {
  const card = document.createElement("div")
  card.className = "item-card"
  const img = document.createElement("img")
  img.className = "item-image"
  img.src = getItemImage(item)
  img.onclick = () => openItemPreview(item)
  const body = document.createElement("div")
  body.className = "item-body"
  const title = document.createElement("div")
  title.className = "item-title"
  const tLeft = document.createElement("div")
  tLeft.textContent = `${item.brand || "未填品牌"} · ${item.style}`
  const tRight = document.createElement("div")
  tRight.className = "item-price"
  tRight.textContent = `¥ ${item.price.toFixed(2)}`
  title.appendChild(tLeft)
  title.appendChild(tRight)
  const meta = document.createElement("div")
  meta.className = "item-meta"
  const m1 = document.createElement("div")
  m1.textContent = item.location ? `地点：${item.location}` : "地点：未填写"
  const m2 = document.createElement("div")
  m2.className = "item-notes"
  m2.textContent = item.notes ? `备注：${item.notes}` : "备注：未填写"
  const m3 = document.createElement("div")
  m3.className = "badge"
  const dt = new Date(item.time)
  m3.textContent = `时间：${dt.toLocaleString()}`
  const actions = document.createElement("div")
  actions.className = "item-actions"
  const edit = document.createElement("button")
  edit.className = "secondary icon-btn"
  edit.textContent = "编辑 ✏️"
  edit.onclick = () => editItem(item.id)
  const share = document.createElement("button")
  share.className = "secondary icon-btn"
  share.textContent = "分享 🔗"
  share.onclick = () => shareItem(item)
  const del = document.createElement("button")
  del.className = "secondary icon-btn"
  del.textContent = "删除 🗑️"
  del.onclick = () => deleteItem(item.id)
  body.appendChild(title)
  body.appendChild(meta)
  meta.appendChild(m1)
  meta.appendChild(m2)
  meta.appendChild(m3)
  actions.appendChild(edit)
  actions.appendChild(share)
  actions.appendChild(del)
  card.appendChild(img)
  card.appendChild(body)
  card.appendChild(actions)
  return card
}

function openItemPreview(item) {
  const list = item.images && item.images.length ? item.images : (item.image ? [item.image] : [])
  const info = `${item.brand||"未填品牌"} · ${item.style}，¥ ${item.price.toFixed(2)}，${item.location||"未填地点"}，${item.notes||"无备注"}`
  showPreview(list, info, 0)
}

function renderCards() {
  if (!els.cardsContainer) return
  const items = getFilteredSortedItems()
  els.cardsContainer.innerHTML = ""
  if (!items.length) {
    const tip = document.createElement("div")
    tip.className = "empty-tip"
    tip.textContent = "还没有衣服记录哦～快去添加吧💕"
    tip.style.gridColumn = "1 / -1"
    tip.style.textAlign = "center"
    tip.style.padding = "20px"
    tip.style.color = "#888"
    els.cardsContainer.appendChild(tip)
    return
  }
  items.forEach(i => els.cardsContainer.appendChild(createItemCard(i)))
}

function editItem(id) {
  const item = state.items.find(i => i.id === id)
  if (!item) return
  const brand = prompt("修改品牌", item.brand || "") ?? item.brand
  const style = prompt("修改款式", item.style) || item.style
  const priceStr = prompt("修改价格", String(item.price))
  const price = priceStr ? parseFloat(priceStr) : item.price
  const location = prompt("修改地点", item.location || "") || item.location
  const notes = prompt("修改备注", item.notes || "") || item.notes
  if (!isNaN(price)) item.price = price
  item.brand = brand
  item.style = style
  item.location = location
  item.notes = notes
  idbPut(item).then(() => loadItems().then(renderAll))
  try { alert("更新成功啦💖") } catch {}
}

function deleteItem(id) {
  if (!confirm("确定要删除这条记录吗？")) return
  idbDelete(id).then(()=>loadItems().then(renderAll))
}

function renderCompare() {
  if (!els.compareBody || !els.summaryContainer) return
  const groups = {}
  state.items.forEach(i => {
    const key = `${i.brand || ""}·${i.style}`
    if (!groups[key]) groups[key] = []
    groups[key].push(i)
  })
  const rows = Object.entries(groups).map(([key, arr]) => {
    const style = key
    const prices = arr.map(a=>a.price)
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const avg = prices.reduce((s,v)=>s+v,0)/prices.length
    return { style, count: arr.length, min, max, avg }
  }).sort((a,b)=>a.style.localeCompare(b.style))
  els.compareBody.innerHTML = ""
  rows.forEach(r => {
    const tr = document.createElement("tr")
    const td1 = document.createElement("td")
    const td2 = document.createElement("td")
    const td3 = document.createElement("td")
    const td4 = document.createElement("td")
    const td5 = document.createElement("td")
    td1.textContent = r.style
    td2.textContent = String(r.count)
    td3.textContent = `¥ ${r.min.toFixed(2)}`
    td4.textContent = `¥ ${r.max.toFixed(2)}`
    td5.textContent = `¥ ${r.avg.toFixed(2)}`
    tr.appendChild(td1)
    tr.appendChild(td2)
    tr.appendChild(td3)
    tr.appendChild(td4)
    tr.appendChild(td5)
    els.compareBody.appendChild(tr)
  })
  const cheapest = state.items.slice().sort((a,b)=>a.price-b.price)[0]
  els.summaryContainer.textContent = cheapest ? `当前最低：${cheapest.brand||"未知品牌"} · ${cheapest.style} ¥ ${cheapest.price.toFixed(2)} @ ${cheapest.location||"未知地点"}` : "暂无数据"
}

function renderAll() {
  console.log("[Render] Rendering all components")
  setFilterOptions()
  renderCards()
  renderCompare()
}

function bindEvents() {
  console.log("[Init] Binding events...")
  
  // Helper for safe binding
  const bind = (el, evt, fn, id) => {
    if (el) {
      el.addEventListener(evt, fn)
      // console.log(`[Init] Bound ${evt} to #${id}`) 
    } else {
      console.warn(`[Init] Element not found: #${id}`)
    }
  }

  bind(els.addBtn, "click", addItemsFromForm, "addBtn")
  bind(els.locateBtn, "click", () => {
    if (!navigator.geolocation) return alert("浏览器不支持或未授权定位")
    navigator.geolocation.getCurrentPosition(pos => {
      state.geo = { lat: pos.coords.latitude, lon: pos.coords.longitude }
      alert("定位成功！")
    }, () => alert("无法获取定位"))
  }, "locateBtn")

  bind(els.styleFilter, "change", e => {
    state.filterStyle = e.target.value
    renderCards()
  }, "styleFilter")

  bind(els.sortSelect, "change", e => {
    state.sort = e.target.value
    renderCards()
  }, "sortSelect")

  bind(els.shareSummaryBtn, "click", shareSummary, "shareSummaryBtn")
  bind(els.exportDocxBtn, "click", exportDocx, "exportDocxBtn")
  
  bind(els.previewBtn, "click", showFormPreview, "previewBtn")
  bind(els.modalClose, "click", hidePreview, "modalClose")
  
  bind(els.previewModal, "click", (e) => {
    if (e.target === els.previewModal || e.target.classList.contains("modal-backdrop")) hidePreview()
  }, "previewModal")

  bind(els.modalPrev, "click", () => stepPreview(-1), "modalPrev")
  bind(els.modalNext, "click", () => stepPreview(1), "modalNext")
  
  document.addEventListener("keydown", (e) => {
    if (els.previewModal && !els.previewModal.classList.contains("active")) return
    if (e.key === "Escape") hidePreview()
    if (e.key === "ArrowLeft") stepPreview(-1)
    if (e.key === "ArrowRight") stepPreview(1)
  })

  if (els.previewStage) {
    els.previewStage.addEventListener("wheel", (e) => {
      e.preventDefault()
      const delta = Math.sign(e.deltaY)
      const s = Math.max(1, Math.min(5, state.scale + (delta < 0 ? 0.2 : -0.2)))
      state.scale = s
      applyTransform()
    }, { passive: false })
    els.previewStage.addEventListener("pointerdown", onPointerDown)
  } else {
    console.warn("[Init] Element not found: #previewStage")
  }

  window.addEventListener("pointermove", onPointerMove)
  window.addEventListener("pointerup", onPointerUp)

  if (els.tabs && els.tabs.length > 0) {
    els.tabs.forEach(t => t.addEventListener("click", () => {
      els.tabs.forEach(x => x.classList.remove("active"))
      t.classList.add("active")
      const tab = t.getAttribute("data-tab")
      if (tab === "list") {
        if (els.listTab) els.listTab.classList.add("active")
        if (els.compareTab) els.compareTab.classList.remove("active")
      } else {
        if (els.compareTab) els.compareTab.classList.add("active")
        if (els.listTab) els.listTab.classList.remove("active")
      }
    }))
  } else {
    console.warn("[Init] No tabs found")
  }

  bind(els.exportBtn, "click", async () => {
    const blob = new Blob([JSON.stringify(state.items)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "比价数据.json"
    a.click()
    URL.revokeObjectURL(url)
  }, "exportBtn")

  bind(els.importBtn, "click", () => els.importFile && els.importFile.click(), "importBtn")
  
  bind(els.importFile, "change", async () => {
    const f = els.importFile.files[0]
    if (!f) return
    const r = new FileReader()
    r.onload = async () => {
      try {
        const data = JSON.parse(r.result)
        if (Array.isArray(data)) {
          for (const item of data) {
            if (!item.images) item.images = item.image ? [item.image] : []
            await idbPut(item)
          }
          await loadItems()
          renderAll()
          alert("导入成功！")
        }
      } catch {
        alert("导入文件格式错误")
      }
    }
    r.readAsText(f)
    if (els.importFile) els.importFile.value = ""
  }, "importFile")
  
  console.log("[Init] Events bound")
}

function showFormPreview() {
  if (!els.imageInput) return
  const files = els.imageInput.files
  const brand = (els.brandInput && els.brandInput.value.trim()) || "未填品牌"
  const style = (els.styleInput && els.styleInput.value.trim()) || "未填款式"
  const price = (els.priceInput && els.priceInput.value) ? `¥ ${parseFloat(els.priceInput.value).toFixed(2)}` : "未填价格"
  const location = (els.locationInput && els.locationInput.value.trim()) || "未填地点"
  const notes = (els.notesInput && els.notesInput.value.trim()) || "无备注"
  if (!files || files.length === 0) return alert("请先选择图片")
  readFilesAsDataUrls(files).then(images => {
    const list = images.map(x=>x.dataUrl)
    const info = `${brand} · ${style}，${price}，${location}，${notes}`
    showPreview(list, info, 0)
  })
}

function hidePreview() {
  if (els.previewModal) els.previewModal.classList.remove("active")
}

function showPreview(list, info, startIndex) {
  state.previewList = list
  state.previewIndex = startIndex || 0
  state.scale = 1
  state.offsetX = 0
  state.offsetY = 0
  if (els.previewInfo) els.previewInfo.textContent = info
  if (els.previewModal) els.previewModal.classList.add("active")
  updateStage()
}

function updateStage() {
  const url = state.previewList[state.previewIndex]
  if (els.previewImg) els.previewImg.src = url
  if (els.previewIndex) els.previewIndex.textContent = `${state.previewIndex + 1} / ${state.previewList.length}`
  applyTransform()
}

function stepPreview(step) {
  if (!state.previewList.length) return
  state.previewIndex = (state.previewIndex + step + state.previewList.length) % state.previewList.length
  state.scale = 1
  state.offsetX = 0
  state.offsetY = 0
  updateStage()
}

function applyTransform() {
  if (els.previewImg) els.previewImg.style.transform = `translate(${state.offsetX}px, ${state.offsetY}px) scale(${state.scale})`
}

function onPointerDown(e) {
  if (els.previewImg) els.previewImg.setPointerCapture(e.pointerId)
  state.pointers[e.pointerId] = { x: e.clientX, y: e.clientY }
}

function onPointerMove(e) {
  if (els.previewModal && !els.previewModal.classList.contains("active")) return
  if (!(e.pointerId in state.pointers)) return
  const prev = state.pointers[e.pointerId]
  state.pointers[e.pointerId] = { x: e.clientX, y: e.clientY }
  const ids = Object.keys(state.pointers)
  if (ids.length === 1) {
    const dx = e.clientX - prev.x
    const dy = e.clientY - prev.y
    state.offsetX += dx
    state.offsetY += dy
    applyTransform()
  } else if (ids.length >= 2) {
    const [id1, id2] = ids.slice(0,2)
    const p1 = state.pointers[id1]
    const p2 = state.pointers[id2]
    const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y)
    if (!state._pinchBase) state._pinchBase = { dist, scale: state.scale }
    const s = Math.max(1, Math.min(5, state._pinchBase.scale * (dist / state._pinchBase.dist)))
    state.scale = s
    applyTransform()
  }
}

function onPointerUp(e) {
  delete state.pointers[e.pointerId]
  if (Object.keys(state.pointers).length < 2) state._pinchBase = null
}

async function shareItem(item) {
  const text = [
    `品牌：${item.brand||"未填"}`,
    `款式：${item.style}`,
    `价格：¥ ${item.price.toFixed(2)}`,
    `地点：${item.location||"未填"}`,
    item.notes ? `备注：${item.notes}` : ""
  ].filter(Boolean).join("\n")
  try {
    const imgUrl = (item.images && item.images[0]) || item.image
    if (navigator.canShare && imgUrl) {
      const res = await fetch(imgUrl)
      const blob = await res.blob()
      const file = new File([blob], "item.jpg", { type: blob.type || "image/jpeg" })
      if (navigator.canShare({ files: [file], text })) {
        await navigator.share({ files: [file], text, title: "逛街比价" })
        return
      }
    }
    if (navigator.share) {
      await navigator.share({ title: "逛街比价", text })
      return
    }
  } catch {}
  try {
    await navigator.clipboard.writeText(text)
    alert("已复制到剪贴板")
  } catch {
    alert("分享失败，请手动复制")
  }
}

async function shareSummary() {
  if (!state.items.length) return alert("暂无数据可分享")
  const total = state.items.reduce((s,i)=>s+i.price,0)
  const avgAll = total / state.items.length
  const byLocation = {}
  const byBrand = {}
  state.items.forEach(i => {
    const k = i.location || "未填地点"
    if (!byLocation[k]) byLocation[k] = []
    byLocation[k].push(i)
    const b = i.brand || "未填品牌"
    if (!byBrand[b]) byBrand[b] = []
    byBrand[b].push(i)
  })
  const lines = [
    "逛街比价汇总（RMB）",
    `总条目：${state.items.length}`,
    `总价：¥ ${total.toFixed(2)}`,
    `平均价：¥ ${avgAll.toFixed(2)}`,
    "按地点分组："
  ]
  Object.entries(byLocation).forEach(([loc, arr]) => {
    const sum = arr.reduce((s,i)=>s+i.price,0)
    const avg = sum / arr.length
    lines.push(`- ${loc}：${arr.length}条，总价 ¥${sum.toFixed(2)}，均价 ¥${avg.toFixed(2)}`)
  })
  lines.push("按品牌分组：")
  Object.entries(byBrand).forEach(([brand, arr]) => {
    const sum = arr.reduce((s,i)=>s+i.price,0)
    const avg = sum / arr.length
    lines.push(`- ${brand}：${arr.length}条，总价 ¥${sum.toFixed(2)}，均价 ¥${avg.toFixed(2)}`)
  })
  const text = lines.join("\n")
  try {
    if (navigator.share) {
      await navigator.share({ title: "逛街比价汇总", text })
      return
    }
  } catch {}
  try {
    await navigator.clipboard.writeText(text)
    alert("汇总已复制到剪贴板")
  } catch {}
}

async function exportDocx() {
  if (!state.items.length) return alert("暂无数据可导出")
  
  const date = new Date()
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const dd = String(date.getDate()).padStart(2, "0")
  const filename = `小天买新衣清单_${yyyy}-${mm}-${dd}.docx`
  const items = state.items.slice()

  if (window.docx && window.saveAs) {
    try {
      const { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, ImageRun, WidthType, AlignmentType } = window.docx
      
      const titlePara = new Paragraph({
        children: [new TextRun({ text: "小天逛街买新衣清单 ✨👗💕", bold: true, color: "ff6fb5", size: 32 })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 }
      })
      
      const headerRow = new TableRow({
        children: ["序号","品牌","款式","价格","地点","备注","图片"].map(t => new TableCell({
          children: [new Paragraph({ children: [new TextRun({ text: t, bold: true })] })],
          width: { size: 100/7, type: WidthType.PERCENTAGE }
        }))
      })

      const rows = await Promise.all(items.map(async (item, idx) => {
        const cells = []
        cells.push(new TableCell({ children: [new Paragraph(String(idx + 1))] }))
        cells.push(new TableCell({ children: [new Paragraph(item.brand || "")] }))
        cells.push(new TableCell({ children: [new Paragraph(item.style || "")] }))
        cells.push(new TableCell({ children: [new Paragraph(`¥ ${item.price.toFixed(2)}`)] }))
        cells.push(new TableCell({ children: [new Paragraph(item.location || "")] }))
        cells.push(new TableCell({ children: [new Paragraph(item.notes || "")] }))
        
        let imageAdded = false
        try {
          const url = (item.images && item.images[0]) || item.image
          if (url && url.startsWith("data:")) {
            const arrBuf = dataUrlToArrayBuffer(url)
            const imgRun = new ImageRun({ data: arrBuf, transformation: { width: 100, height: 100 } })
            cells.push(new TableCell({ children: [new Paragraph({ children: [imgRun] })] }))
            imageAdded = true
          }
        } catch (e) { console.error(e) }
        
        if (!imageAdded) {
          cells.push(new TableCell({ children: [new Paragraph(`[图片描述：${item.brand}-${item.style}]`) ] }))
        }
        return new TableRow({ children: cells })
      }))

      const table = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...rows]
      })

      const total = items.reduce((s,i)=>s+i.price,0)
      const avg = items.length ? (total / items.length) : 0
      
      const stats = [
        new Paragraph({ children: [new TextRun({ text: `\n总件数：${items.length}`, bold: true })] }),
        new Paragraph({ children: [new TextRun({ text: `总价：¥ ${total.toFixed(2)}`, bold: true })] }),
        new Paragraph({ children: [new TextRun({ text: `平均价格：¥ ${avg.toFixed(2)}`, bold: true })] })
      ]

      const doc = new Document({
        sections: [{ children: [titlePara, table, ...stats] }]
      })

      const blob = await Packer.toBlob(doc)
      window.saveAs(blob, filename)
      return
    } catch (e) {
      console.error("Docx export failed, trying fallback...", e)
    }
  } else {
    alert("Word 导出组件未加载，将尝试使用简易模式")
  }

  try {
    const htmlParts = []
    htmlParts.push('<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">')
    htmlParts.push('<head><meta charset="utf-8"><title>清单</title></head><body>')
    htmlParts.push('<h1 style="color:#ff6fb5;text-align:center;">小天逛街买新衣清单 ✨👗💕</h1>')
    htmlParts.push('<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;">')
    htmlParts.push('<tr><th>序号</th><th>品牌</th><th>款式</th><th>价格</th><th>地点</th><th>备注</th><th>图片</th></tr>')
    
    state.items.forEach((item, idx) => {
      const desc = `[图片描述：${item.brand}-${item.style}]`
      htmlParts.push(`<tr><td>${idx+1}</td><td>${item.brand||""}</td><td>${item.style||""}</td><td>¥ ${item.price.toFixed(2)}</td><td>${item.location||""}</td><td>${item.notes||""}</td><td>${desc}</td></tr>`)
    })
    htmlParts.push('</table>')
    const total = state.items.reduce((s,i)=>s+i.price,0)
    const avg = state.items.length ? (total / state.items.length) : 0
    htmlParts.push(`<p><b>总件数：</b>${state.items.length} <br> <b>总价：</b>¥ ${total.toFixed(2)} <br> <b>平均价格：</b>¥ ${avg.toFixed(2)}</p>`)
    htmlParts.push('</body></html>')
    
    const blob = new Blob([htmlParts.join("")], { type: 'application/msword' })
    if (window.saveAs) window.saveAs(blob, filename)
    else {
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
    }
  } catch (e) {
    alert("导出失败：" + e.message)
  }
}

function dataUrlToArrayBuffer(dataUrl) {
  const parts = dataUrl.split(',')
  const base64 = parts[1]
  const byteStr = atob(base64)
  const buf = new ArrayBuffer(byteStr.length)
  const arr = new Uint8Array(buf)
  for (let i=0;i<byteStr.length;i++) arr[i] = byteStr.charCodeAt(i)
  return buf
}

async function init() {
  console.log("[Init] Starting...")
  
  // 1. Initialize DOM elements first
  initEls()
  
  try {
    // 2. Open DB
    state.db = await openDB()
    console.log("[Init] DB Opened")
    
    // 3. Load items
    await loadItems()
    console.log("[Init] Items Loaded")
    
    // 4. Render immediately (independent of events)
    renderAll()
    console.log("[Init] Rendered")
    
    // 5. Bind events (safe mode)
    bindEvents()
    
    // 6. Persistence
    if (navigator.storage && navigator.storage.persist) {
      const granted = await navigator.storage.persist()
      const badge = document.getElementById('persistBadge')
      if (badge) {
        if (granted) { badge.textContent = '已启用持久化 ✔'; badge.classList.remove('failed') }
        else { badge.textContent = '持久化未授予 ⚠'; badge.classList.add('failed') }
      }
    }
  } catch (e) {
    console.error("[Init] Error:", e)
  }
}

// 确保 DOM 加载完成后执行 init
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init)
} else {
  init()
}
