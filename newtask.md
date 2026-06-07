# Task: Ganti Tombol Titik Tiga → Tombol "Edit" pada Halaman Membership

## Konteks Proyek

- **Framework Frontend**: React + TypeScript (Vite)
- **Framework Backend**: Django (Python)
- **File Utama yang Dimodifikasi**:
  - Frontend: `frontend/src/pages/Membership.tsx`
  - Backend: `backend/membership/views.py`, `backend/membership/urls.py`
- **Auth Context**: `frontend/src/context/AuthContext.tsx` → expose `user.isAdmin` dan `user.roles[]`
- **Sistem Izin Backend**: `backend/users/permissions.py` → gunakan `staff_required` atau `role_required`
- **Model Membership**: `backend/membership/models.py`
  - `Membership.id_membership` (UUID)
  - `Membership.id_user` (FK → CustomUser)
  - `Membership.id_plan` (FK → MembershipPlan)
  - `Membership.status` (BooleanField)
  - `Membership.start_date` (DateTimeField, nullable)
  - `Membership.expiry_date` (DateTimeField, nullable)
- **Model User (CustomUser)**: field `id_user` (UUID)
- **Existing API**: `GET /api/membership/all/` → `all_memberships_view` → sudah mengembalikan `rawUserId` per member

---

## Tujuan Fitur

Mengganti tombol **titik tiga (`MoreVertical`)** pada kolom `Actions` di tabel halaman Membership (`Membership.tsx`) dengan tombol **"Edit"** yang fungsional, sehingga admin yang berwenang dapat:

1. Menambahkan membership baru untuk user yang belum memiliki membership atau sudah expired.
2. Mengubah tanggal kadaluarsa (`expiry_date`) dari membership aktif seorang user.
3. Terdapat **double verification / konfirmasi dua langkah** sebelum submit perubahan dikirim ke server.

---

## Spesifikasi Teknis

### 1. Frontend — `frontend/src/pages/Membership.tsx`

#### A. Hanya tampilkan tombol Edit untuk Admin

```tsx
// Ambil user dari auth context
const { user } = useAuth();
const isAdmin = user?.isAdmin ?? false;

// Di kolom Actions, ganti MoreVertical dengan:
{isAdmin && (
  <button
    id={`edit-membership-${member.id}`}
    onClick={() => openEditModal(member)}
    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold
               text-primary border border-primary/30 rounded-lg
               hover:bg-primary/10 transition-all"
  >
    <Pencil className="w-3.5 h-3.5" />
    Edit
  </button>
)}
```

- Import `Pencil` dari `lucide-react` dan `useAuth` dari `../context/AuthContext`.
- Jika bukan admin, kolom Actions kosong (atau tampilkan dash).

#### B. State untuk Modal Edit

```tsx
const [editTarget, setEditTarget] = useState<MemberData | null>(null);
const [editModalOpen, setEditModalOpen] = useState(false);
const [newExpiryDate, setNewExpiryDate] = useState('');
const [confirmStep, setConfirmStep] = useState<1 | 2>(1); // Double verification step
const [isSubmitting, setIsSubmitting] = useState(false);
const [editError, setEditError] = useState<string | null>(null);

function openEditModal(member: MemberData) {
  setEditTarget(member);
  setNewExpiryDate('');
  setConfirmStep(1);
  setEditError(null);
  setEditModalOpen(true);
}

function closeEditModal() {
  setEditModalOpen(false);
  setEditTarget(null);
  setConfirmStep(1);
}
```

#### C. Fungsi Submit ke API

```tsx
async function handleEditSubmit() {
  if (!editTarget || !newExpiryDate) return;
  setIsSubmitting(true);
  setEditError(null);
  try {
    await apiRequest('/api/membership/edit/', {
      method: 'PATCH',
      body: {
        user_id: editTarget.rawUserId, // rawUserId sudah dikirim dari backend
        expiry_date: newExpiryDate,    // format ISO: "YYYY-MM-DD"
      },
    });
    // Refresh data tabel
    const data = await apiRequest<{ members: MemberData[] }>('/api/membership/all/');
    setMembers(data.members);
    closeEditModal();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal mengupdate membership.';
    setEditError(msg);
    setConfirmStep(1); // Reset ke step 1 jika error
  } finally {
    setIsSubmitting(false);
  }
}
```

> **Catatan**: `rawUserId` sudah ada di response `GET /api/membership/all/` (field `rawUserId`). Pastikan `MemberData` interface di-update dengan field `rawUserId: string`.

#### D. Update Interface `MemberData`

```tsx
interface MemberData {
  id: string;
  name: string;
  email: string;
  registrationDate: string;
  expirationDate: string;
  status: 'Member' | 'Non-Member';
  rawUserId: string; // ← tambahkan ini
}
```

#### E. Modal Double Verification

Render modal di luar tabel (sebelum closing `</PageTransition>`):

```tsx
{editModalOpen && editTarget && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-surface-container rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4 border border-surface-container-highest"
    >
      {/* STEP 1: Form Input Tanggal */}
      {confirmStep === 1 && (
        <>
          <h2 className="text-xl font-bold text-on-surface mb-1">Edit Membership</h2>
          <p className="text-sm text-on-surface-variant mb-6">
            Mengubah kadaluarsa membership untuk <span className="font-semibold text-on-surface">{editTarget.name}</span>
          </p>

          <div className="space-y-4">
            {/* Info Member (read-only) */}
            <div className="bg-surface-container-low rounded-xl px-4 py-3 text-sm">
              <div className="text-on-surface-variant">ID Member</div>
              <div className="font-semibold text-on-surface">{editTarget.id}</div>
              <div className="text-on-surface-variant mt-1">Kadaluarsa Sekarang</div>
              <div className="font-semibold text-on-surface">{editTarget.expirationDate}</div>
            </div>

            {/* Input Tanggal Baru */}
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">
                Tanggal Kadaluarsa Baru <span className="text-error">*</span>
              </label>
              <input
                type="date"
                id="edit-expiry-date"
                value={newExpiryDate}
                onChange={(e) => setNewExpiryDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-2.5 bg-surface-container-low border border-surface-container-highest
                           rounded-xl text-on-surface focus:ring-2 focus:ring-primary/20 focus:border-primary/50
                           outline-none transition-all"
              />
            </div>
          </div>

          {editError && (
            <p className="mt-3 text-sm text-error">{editError}</p>
          )}

          <div className="flex justify-end gap-3 mt-6">
            <button onClick={closeEditModal} className="px-4 py-2 text-sm text-on-surface-variant hover:text-on-surface transition-colors">
              Batal
            </button>
            <button
              disabled={!newExpiryDate}
              onClick={() => setConfirmStep(2)}
              className="px-5 py-2 text-sm font-semibold bg-primary text-on-primary rounded-xl
                         hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Lanjutkan →
            </button>
          </div>
        </>
      )}

      {/* STEP 2: Konfirmasi Akhir (Double Verification) */}
      {confirmStep === 2 && (
        <>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-warning" />
            </div>
            <h2 className="text-xl font-bold text-on-surface">Konfirmasi Perubahan</h2>
          </div>

          <p className="text-sm text-on-surface-variant mb-4">
            Pastikan data berikut sudah benar sebelum menyimpan:
          </p>

          <div className="bg-surface-container-low rounded-xl px-4 py-4 space-y-2 text-sm mb-6">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Nama</span>
              <span className="font-semibold text-on-surface">{editTarget.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Kadaluarsa Lama</span>
              <span className="font-semibold text-on-surface">{editTarget.expirationDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Kadaluarsa Baru</span>
              <span className="font-bold text-primary">{newExpiryDate}</span>
            </div>
          </div>

          {editError && (
            <p className="mb-3 text-sm text-error">{editError}</p>
          )}

          <div className="flex justify-end gap-3">
            <button
              onClick={() => setConfirmStep(1)}
              className="px-4 py-2 text-sm text-on-surface-variant hover:text-on-surface transition-colors"
            >
              ← Kembali
            </button>
            <button
              disabled={isSubmitting}
              onClick={handleEditSubmit}
              className="px-5 py-2 text-sm font-semibold bg-primary text-on-primary rounded-xl
                         hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2 transition-all"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </>
      )}
    </motion.div>
  </div>
)}
```

- Import `AlertTriangle` dari `lucide-react`.

---

### 2. Backend — `backend/membership/views.py`

Tambahkan view baru `edit_membership_view`:

```python
from django.utils.dateparse import parse_date
from django.utils import timezone
import datetime

@require_http_methods(['PATCH'])
def edit_membership_view(request):
    """
    Admin-only. Mengubah expiry_date membership seorang user.
    Jika user belum punya membership, buat membership baru (status=True).
    Body: { "user_id": "<uuid>", "expiry_date": "YYYY-MM-DD" }
    """
    denied = staff_required(request)
    if denied:
        return denied

    data = parse_request_data(request)
    user_id = data.get('user_id')
    expiry_date_str = data.get('expiry_date')

    if not user_id or not expiry_date_str:
        return JsonResponse({'message': 'user_id dan expiry_date wajib diisi.'}, status=400)

    parsed_date = parse_date(expiry_date_str)
    if not parsed_date:
        return JsonResponse({'message': 'Format tanggal tidak valid. Gunakan YYYY-MM-DD.'}, status=400)

    # Konversi date → datetime (end of day, timezone aware)
    expiry_dt = timezone.make_aware(
        datetime.datetime.combine(parsed_date, datetime.time(23, 59, 59))
    )

    if expiry_dt <= timezone.now():
        return JsonResponse({'message': 'Tanggal kadaluarsa harus di masa depan.'}, status=400)

    try:
        user = CustomUser.objects.get(id_user=user_id)
    except CustomUser.DoesNotExist:
        return JsonResponse({'message': 'User tidak ditemukan.'}, status=404)

    # Cari membership aktif atau buat baru
    membership = Membership.objects.filter(id_user=user).order_by('-start_date').first()

    if membership:
        membership.expiry_date = expiry_dt
        membership.status = True  # Aktifkan kembali jika sebelumnya expired
        membership.save(update_fields=['expiry_date', 'status'])
    else:
        # Buat membership baru jika belum ada, gunakan plan pertama (termurah)
        default_plan = MembershipPlan.objects.order_by('price').first()
        if not default_plan:
            return JsonResponse({'message': 'Tidak ada plan membership tersedia.'}, status=500)
        membership = Membership.objects.create(
            id_user=user,
            id_plan=default_plan,
            status=True,
            start_date=timezone.now(),
            expiry_date=expiry_dt,
        )

    return JsonResponse({
        'message': 'Membership berhasil diperbarui.',
        'membership': {
            'id': str(membership.id_membership),
            'user': user.display_name,
            'expiry_date': membership.expiry_date.strftime('%b %d, %Y'),
            'status': 'Aktif' if membership.status else 'Nonaktif',
        }
    })
```

---

### 3. Backend — `backend/membership/urls.py`

Tambahkan URL baru:

```python
from django.urls import path
from . import views

urlpatterns = [
    path('plans/', views.membership_plans_view, name='membership-plans'),
    path('all/', views.all_memberships_view, name='all-memberships'),
    path('edit/', views.edit_membership_view, name='edit-membership'),  # ← tambah ini
]
```

---

## Checklist Implementasi

- [ ] **`Membership.tsx`** — Update interface `MemberData` dengan field `rawUserId: string`
- [ ] **`Membership.tsx`** — Import `useAuth` dari context, `Pencil` dan `AlertTriangle` dari `lucide-react`
- [ ] **`Membership.tsx`** — Tambahkan state modal (`editModalOpen`, `editTarget`, `newExpiryDate`, `confirmStep`, `isSubmitting`, `editError`)
- [ ] **`Membership.tsx`** — Tambahkan fungsi `openEditModal`, `closeEditModal`, `handleEditSubmit`
- [ ] **`Membership.tsx`** — Ganti `<button><MoreVertical /></button>` → tombol Edit (hanya tampil jika `isAdmin`)
- [ ] **`Membership.tsx`** — Render `<AnimatePresence>` + modal double verification (step 1 & step 2)
- [ ] **`views.py`** — Tambahkan import `parse_date`, `datetime`, `timezone`
- [ ] **`views.py`** — Tambahkan fungsi `edit_membership_view`
- [ ] **`urls.py`** — Daftarkan route `path('edit/', views.edit_membership_view, name='edit-membership')`

---

## Catatan Penting

> **Keamanan**: Endpoint `PATCH /api/membership/edit/` WAJIB diproteksi dengan `staff_required`. Jika user bukan admin/staff, backend mengembalikan HTTP 403. Frontend juga harus menyembunyikan tombol Edit secara kondisional berdasarkan `user.isAdmin`.

> **Double Verification**: Modal terdiri dari 2 langkah:
> - **Step 1** → Admin mengisi tanggal kadaluarsa baru, lalu klik "Lanjutkan"
> - **Step 2** → Admin melihat ringkasan perubahan (nama, kadaluarsa lama vs baru), lalu konfirmasi dengan klik "Simpan Perubahan"

> **Tidak ada tombol MoreVertical**: Hapus import `MoreVertical` dari `lucide-react` jika sudah tidak digunakan di tempat lain.

> **`rawUserId`**: Field ini sudah ada di response `GET /api/membership/all/` (line 110 di `views.py`). Pastikan `MemberData` interface mengikutsertakan field ini agar bisa dikirim ke endpoint edit.
