# Referensi Admin master/settings — BELUM DITERAPKAN

Kedua salinan SQL berikut merupakan bukti provenance, **bukan migrasi yang disetujui atau instruksi eksekusi**. Komentar instruksi lama di dalam blob dipertahankan agar identitas sumber tetap utuh.

- [Baseline master UNSAFE](admin-master-data.baseline.UNSAFE.reference.sql): JANGAN DITERAPKAN. Mutasi profil/status sekolah generik melewati workflow owner; delete tidak mengikat parameter; pagination list tidak stabil. Tidak ada UI pemanggil save/delete dan tidak ada fallback direct write.
- [Owner settings reference](admin-platform-settings.owner.reference.sql): belum diterapkan pada backend target. Diuji hanya terhadap fixture PostgreSQL dalam memori dengan data sintetis. Memerlukan review schema/prasyarat/ACL target dan persetujuan terpisah sebelum deployment.

Lihat [laporan batch](../../audit/B8_ADMIN_MASTER_SETTINGS_2026-12-04.md) dan [manifest blob](../../audit/ADMIN_MASTER_SETTINGS_PROVENANCE.json).
