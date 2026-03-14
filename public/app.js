const API = '';
let currentPage = 1;
const PAGE_LIMIT = 20;

// --- DOM参照 ---
const uploadArea = document.getElementById('upload-area');
const fileInput = document.getElementById('file-input');
const uploadContent = document.getElementById('upload-content');
const uploadingOverlay = document.getElementById('uploading-overlay');
const receiptList = document.getElementById('receipt-list');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalContent = document.getElementById('modal-content');
const toastEl = document.getElementById('toast');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const pageInfo = document.getElementById('page-info');

// --- アップロード処理 ---
uploadArea.addEventListener('click', () => fileInput.click());

uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('drag-over'));

uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('drag-over');
  const file = e.dataTransfer?.files[0];
  if (file) handleUpload(file);
});

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) handleUpload(file);
  fileInput.value = '';
});

async function handleUpload(file) {
  if (!file.type.startsWith('image/')) {
    showToast('画像ファイルを選択してください', 'error');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showToast('10MB以下の画像を選択してください', 'error');
    return;
  }

  // クライアント側でリサイズ（~1500px幅）
  let uploadFile = file;
  try {
    uploadFile = await resizeImage(file, 1500);
  } catch {
    // リサイズ失敗時はそのまま使用
  }

  setUploading(true);

  const formData = new FormData();
  formData.append('image', uploadFile);

  try {
    const res = await fetch(`${API}/api/receipts/upload`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'アップロード失敗');
    }
    showToast(`「${json.data.store_name}」を保存しました`, 'success');
    currentPage = 1;
    loadReceipts();
  } catch (e) {
    showToast(e.message || 'エラーが発生しました', 'error');
  } finally {
    setUploading(false);
  }
}

function setUploading(loading) {
  if (loading) {
    uploadContent.classList.add('hidden');
    uploadingOverlay.classList.add('active');
  } else {
    uploadContent.classList.remove('hidden');
    uploadingOverlay.classList.remove('active');
  }
}

// 画像リサイズ（Canvas API）
function resizeImage(file, maxWidth) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.width <= maxWidth) {
        resolve(file);
        return;
      }
      const scale = maxWidth / img.width;
      const canvas = document.createElement('canvas');
      canvas.width = maxWidth;
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) { reject(new Error('resize failed')); return; }
        resolve(new File([blob], file.name, { type: 'image/jpeg' }));
      }, 'image/jpeg', 0.85);
    };
    img.onerror = reject;
    img.src = url;
  });
}

// --- 一覧取得 ---
async function loadReceipts() {
  try {
    const res = await fetch(`${API}/api/receipts?page=${currentPage}&limit=${PAGE_LIMIT}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error);
    renderReceipts(json.data, json.meta);
  } catch (e) {
    receiptList.innerHTML = `<p style="color:#DC2626;text-align:center;padding:24px">${e.message}</p>`;
  }
}

function renderReceipts(receipts, meta) {
  receiptList.innerHTML = '';

  if (!receipts.length) {
    receiptList.innerHTML = `
      <div class="empty-state">
        <div class="icon">🧾</div>
        <p>まだレシートがありません</p>
        <p>上のエリアに写真をアップロードしてください</p>
      </div>`;
    updatePagination(meta);
    return;
  }

  // 月別グループ化
  const groups = {};
  for (const r of receipts) {
    const key = r.purchase_date ? r.purchase_date.slice(0, 7) : '日付不明';
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  }

  for (const [month, items] of Object.entries(groups)) {
    const section = document.createElement('div');
    section.className = 'month-section';

    const label = month === '日付不明' ? '日付不明' : formatMonth(month);
    section.innerHTML = `<div class="month-label">${label}</div>`;

    for (const r of items) {
      section.appendChild(createReceiptCard(r));
    }
    receiptList.appendChild(section);
  }

  updatePagination(meta);
}

function createReceiptCard(r) {
  const card = document.createElement('div');
  card.className = 'receipt-card';

  const date = r.purchase_date ? formatDate(r.purchase_date) : '';
  const amount = r.total_amount != null ? `¥${r.total_amount.toLocaleString()}` : '';

  card.innerHTML = `
    <div class="info">
      <div class="store">${escapeHtml(r.store_name)}</div>
      <div class="meta">${[date, amount ? '' : ''].filter(Boolean).join(' · ')}</div>
    </div>
    <div class="amount">${amount}</div>
    <button class="delete-btn" title="削除">×</button>
  `;

  card.addEventListener('click', (e) => {
    if (!e.target.classList.contains('delete-btn')) {
      openModal(r.id);
    }
  });

  card.querySelector('.delete-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    deleteReceipt(r.id, r.store_name);
  });

  return card;
}

function updatePagination(meta) {
  const totalPages = Math.ceil(meta.total / meta.limit);
  pageInfo.textContent = `${meta.page} / ${totalPages || 1}`;
  prevBtn.disabled = meta.page <= 1;
  nextBtn.disabled = meta.page >= totalPages;
}

prevBtn.addEventListener('click', () => { currentPage--; loadReceipts(); });
nextBtn.addEventListener('click', () => { currentPage++; loadReceipts(); });

// --- 詳細モーダル ---
async function openModal(id) {
  modalContent.innerHTML = '<div style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></div>';
  modalBackdrop.classList.add('active');

  try {
    const res = await fetch(`${API}/api/receipts/${id}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error);
    renderModal(json.data);
  } catch (e) {
    modalContent.innerHTML = `<p style="color:#DC2626">${e.message}</p>`;
  }
}

function renderModal(r) {
  const items = r.items ?? [];
  const itemRows = items.map((item) => `
    <tr>
      <td>${escapeHtml(item.item_name)}</td>
      <td style="text-align:center">${item.quantity}</td>
      <td style="text-align:right">${item.subtotal != null ? `¥${item.subtotal.toLocaleString()}` : '-'}</td>
    </tr>
  `).join('');

  modalContent.innerHTML = `
    <div class="modal-header">
      <h2>${escapeHtml(r.store_name)}</h2>
      <button class="modal-close" id="modal-close-btn">✕</button>
    </div>
    <div class="modal-meta">
      <div class="meta-item"><label>日付</label><span>${r.purchase_date ?? '-'}</span></div>
      <div class="meta-item"><label>時刻</label><span>${r.purchase_time ?? '-'}</span></div>
      <div class="meta-item"><label>合計</label><span>${r.total_amount != null ? `¥${r.total_amount.toLocaleString()}` : '-'}</span></div>
      <div class="meta-item"><label>支払方法</label><span>${r.payment_method ?? '-'}</span></div>
    </div>
    ${items.length > 0 ? `
    <table class="items-table">
      <thead><tr><th>商品名</th><th style="text-align:center">数量</th><th style="text-align:right">金額</th></tr></thead>
      <tbody>${itemRows}</tbody>
    </table>
    ` : ''}
    ${r.total_amount != null ? `
    <div class="total-row">
      <span>合計</span>
      <span>¥${r.total_amount.toLocaleString()}</span>
    </div>
    ` : ''}
  `;

  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
}

function closeModal() {
  modalBackdrop.classList.remove('active');
}

modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeModal();
});

// --- 削除 ---
async function deleteReceipt(id, storeName) {
  if (!confirm(`「${storeName}」を削除しますか？`)) return;

  try {
    const res = await fetch(`${API}/api/receipts/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error);
    showToast('削除しました', 'success');
    loadReceipts();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// --- ユーティリティ ---
function showToast(msg, type = '') {
  toastEl.textContent = msg;
  toastEl.className = `toast ${type}`;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 3000);
}

function formatMonth(ym) {
  const [y, m] = ym.split('-');
  return `${y}年${parseInt(m, 10)}月`;
}

function formatDate(dateStr) {
  const [, m, d] = dateStr.split('-');
  return `${parseInt(m, 10)}/${parseInt(d, 10)}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// --- 初期化 ---
loadReceipts();
