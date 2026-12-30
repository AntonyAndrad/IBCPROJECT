// Cole aqui os dados do seu projeto Supabase (Project Settings > API).
// Use somente a chave "anon / publishable". Nunca coloque a "service_role".
const SUPABASE_URL = "https://cmnssyemlodclvaehias.supabase.co";
const SUPABASE_KEY = "sb_publishable_0xoehhFsW4ShtcjmNxzvew_SnbEM8Uf";

const LOCAL = !(SUPABASE_URL && SUPABASE_KEY);
const db = LOCAL ? bancoLocal() : SUPABASE_URL && SUPABASE_KEY ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const TIPOS = { culto: "Fotos dos cultos", mes: "Retrospectiva do mês", ano: "Retrospectiva do ano", arte: "Imagens e logos" };

async function buscarPosts() {
  const { data, error } = await db.from("posts").select("*").order("data", { ascending: false });
  if (error) throw error;
  return data;
}
const urlDe = (caminho) => db.storage.from("midia").getPublicUrl(caminho).data.publicUrl;
const linkDe = (caminho) => LOCAL ? urlDe(caminho) : urlDe(caminho) + "?download";

// Monta o cartão usando textContent, para nenhum título virar código na página.
function cartao(p) {
  const f = document.createElement("figure");
  const a = document.createElement("a");
  a.href = linkDe(p.caminho); a.download = p.titulo;
  const img = document.createElement("img");
  img.src = urlDe(p.caminho); img.alt = p.titulo; img.loading = "lazy";
  a.append(img);
  const c = document.createElement("figcaption");
  c.textContent = p.titulo + " (" + p.data.split("-").reverse().join("/") + ")";
  f.append(a, c);
  return f;
}

// MODO DE TESTE (sem Supabase): guarda tudo só neste navegador. Não tem proteção por senha.
function bancoLocal() {
  const urls = {};
  const abrir = new Promise((ok, erro) => {
    const r = indexedDB.open("ibc-teste", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("posts", { keyPath: "id", autoIncrement: true }); r.result.createObjectStore("midia"); };
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
  });
  const fazer = async (loja, modo, acao) => {
    const banco = await abrir;
    return new Promise((ok, erro) => {
      const t = banco.transaction(loja, modo), r = acao(t.objectStore(loja));
      t.oncomplete = () => ok(r.result); t.onerror = () => erro(t.error);
    });
  };
  async function listar() {
    const posts = await fazer("posts", "readonly", s => s.getAll());
    for (const p of posts) if (!urls[p.caminho]) {
      const arq = await fazer("midia", "readonly", s => s.get(p.caminho));
      if (arq) urls[p.caminho] = URL.createObjectURL(arq);
    }
    return { data: posts.sort((a, b) => b.data.localeCompare(a.data)) };
  }
  return {
    from: () => ({
      select: () => ({ order: listar }),
      insert: async p => { await fazer("posts", "readwrite", s => s.add(p)); return {}; },
      delete: () => ({ eq: async (_, id) => { await fazer("posts", "readwrite", s => s.delete(id)); return {}; } })
    }),
    storage: { from: () => ({
      upload: async (c, arq) => { await fazer("midia", "readwrite", s => s.put(arq, c)); return {}; },
      remove: async ([c]) => fazer("midia", "readwrite", s => s.delete(c)),
      getPublicUrl: c => ({ data: { publicUrl: urls[c] } })
    }) },
    auth: { getSession: async () => ({ data: {} }), signInWithPassword: async () => ({}), signOut: async () => {} }
  };
}
