"use client";

import MasterDataWorkspace from "@/components/admin/master-data-workspace";

export default function AdminMasterSettingsPage() {
  return (
    <MasterDataWorkspace
      table="settings"
      title="Settings"
      description="Konfigurasi platform dari tabel settings. Nilai hanya tersedia untuk super admin; UUID dibuat otomatis dan tidak dapat diubah. BOOL disimpan sebagai teks 0 atau 1."
      searchPlaceholder="Cari grup, nama, atau deskripsi…"
      createLabel="Tambah Setting"
      columns={[
        { key: "group", label: "Grup" },
        { key: "name", label: "Nama" },
        { key: "value", label: "Nilai" },
        { key: "type", label: "Tipe" },
        { key: "options", label: "Opsi" },
        { key: "description", label: "Deskripsi" },
      ]}
      fields={[
        { name: "group", label: "Grup", required: true, default: "SYSTEM", maxLength: 50 },
        { name: "name", label: "Nama", required: true, maxLength: 50 },
        { name: "type", label: "Tipe", type: "select", required: true, default: "TEXT", options: [
          { value: "BOOL", label: "BOOL" }, { value: "TEXT", label: "TEXT" }, { value: "OPTIONS", label: "OPTIONS" },
        ] },
        { name: "value", label: "Nilai", type: "settingValue", emptyString: true, preserveWhitespace: true, maxLength: 255 },
        { name: "options", label: "Opsi", emptyString: true, preserveWhitespace: true, maxLength: 255, hint: "Teks opsi sesuai kontrak konsumen; tidak dipecah atau diubah otomatis." },
        { name: "description", label: "Deskripsi", type: "textarea", emptyString: true, preserveWhitespace: true },
      ]}
    />
  );
}
