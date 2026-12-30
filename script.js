// Data disimpan di browser (localStorage), jadi tidak perlu server.
let barang = JSON.parse(localStorage.getItem("barang")) || [];
let total = Number(localStorage.getItem("total")) || 0;

const rupiah = (angka) => "Rp" + angka.toLocaleString("id-ID");

function simpan() {
  localStorage.setItem("barang", JSON.stringify(barang));
  localStorage.setItem("total", total);
}

function tampilkan() {
  const daftar = document.getElementById("daftar");
  daftar.innerHTML = "";

  barang.forEach((item, i) => {
    const baris = document.createElement("tr");
    [item.nama, rupiah(item.harga), item.stok].forEach((isi) => {
      const kolom = document.createElement("td");
      kolom.textContent = isi;
      baris.appendChild(kolom);
    });

    const aksi = document.createElement("td");
    const jual = document.createElement("button");
    jual.textContent = "Jual 1";
    jual.disabled = item.stok === 0;
    jual.onclick = () => {
      barang[i].stok -= 1;
      total += item.harga;
      simpan();
      tampilkan();
    };
    aksi.appendChild(jual);
    baris.appendChild(aksi);
    daftar.appendChild(baris);
  });

  document.getElementById("total").textContent = rupiah(total);
}

document.getElementById("form-barang").onsubmit = (e) => {
  e.preventDefault();
  barang.push({
    nama: document.getElementById("nama").value,
    harga: Number(document.getElementById("harga").value),
    stok: Number(document.getElementById("stok").value),
  });
  e.target.reset();
  simpan();
  tampilkan();
};

tampilkan();
