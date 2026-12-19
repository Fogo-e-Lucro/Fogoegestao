/* Clientes: os cadastrados, com a saúde do Hoje (hjSaude), a pauta do mês e o próximo post.
   A linha abre a ficha do cliente (os campos do app antigo em clientes_base, mais a parte criativa) e o Postagens da ponta leva pro calendário dele.
   Senhas só pra administrador, como no antigo. Sem "Novo cliente" e sem excluir: criar ou apagar cliente fica pra quando o David liberar. */

const clLin = ({x, c, st}, h, mes, nomeMes) => {
  const pauta = x.ps.filter(p => pgData(p).startsWith(mes)).length, pr = x.ps.find(p => pgData(p) >= h);
  const dot = st ? `<i class="dot s-${st}"></i>` : '<i class="dot" style="--e:var(--g2)"></i>';
  return `<div class="clr">${pgAv(x, 44)}<div class="c2"><button type="button" class="clr-a" data-a="clFicha" data-v="${esc(x.k)}"><b>${esc(x.nome)}</b></button><p>${dot}${c ? nn(c, 'tarefa atrasada', 'tarefas atrasadas') : st ? 'Em dia' : 'Sem tarefa nem post há 45 dias'}</p></div><div class="c3"><small>Pauta de ${esc(nomeMes)}</small><span class="num">${pauta ? nn(pauta, 'post', 'posts') : 'nenhum post'}</span></div><div class="c4"><small>Próximo post</small><span>${pr ? esc(pgQuando(pr)) : 'nada marcado'}</span></div><a class="lk" href="${pgH(x.k)}" data-a="cli" data-v="${esc(x.k)}" aria-label="Postagens de ${esc(x.nome)}">${ic('calendar-blank')}<span>Postagens</span></a></div>`;
};

R.clientes = () => {
  const h = hojeStr(), ix = pgIdx(), s = hjSaude(ix), okS = new Set(s.ok.map(x => x.k)), nomeMes = dia(h).toLocaleDateString('pt-BR', {month: 'long'});
  const l = ix.l.filter(x => x.c).map(x => { const c = s.n.get(x.k) || 0; return {x, c, st: c >= 3 ? 'risco' : c ? 'atencao' : okS.has(x.k) ? 'ok' : ''}; }).sort((a, b) => b.c - a.c);
  const nr = l.filter(o => o.st === 'risco').length, na = l.filter(o => o.st === 'atencao').length;
  sec('clientes').innerHTML = `<div class="topo"><div><h2>Clientes</h2><p>${nn(l.length, 'cliente', 'clientes')}, ${nr} em risco, ${na} em atenção</p></div></div>
<div class="cls">${l.map(o => clLin(o, h, h.slice(0, 7), nomeMes)).join('') || '<p class="vz">Nenhum cliente cadastrado.</p>'}</div>`;
};

/* ===== ficha do cliente: a janela do lead (cmmod e peças cmj- do comercial.js), com o topo na cor do cliente e um quadrado de cor por assunto =====
   Seção: t título, i ícone, q cor do quadrado, id âncora (o "Preencher" do resumo leva até ela), adm só administrador, f campos.
   Campo: [nome no banco, rótulo, tipo, dica]. Tipos: '' texto, w texto largo, x texto longo, l lista (um por linha), f telefone, e e-mail, u link,
   c cor (quadrado e código), g grupo de marcar (dica = [[campo, nome], ...]) e o linhas (CL_O). */
const CL_VENDE = [['modSalao', 'Salão'], ['modDelivery', 'Delivery'], ['modDrive', 'Drive-thru'], ['modReserva', 'Reserva']];
const CL_TEM = [['estacionamento', 'Estacionamento'], ['petFriendly', 'Aceita pet'], ['ar', 'Ar-condicionado'], ['acessivel', 'Acessível']];
const CL_ATENDE = [['vegano', 'Vegano'], ['vegetariano', 'Vegetariano'], ['semGluten', 'Sem glúten'], ['semLactose', 'Sem lactose'], ['kids', 'Opções kids']];
const CL_SEC = [
  {t: 'Identificação', i: 'storefront', q: 'var(--hc1)', f: [['nome', 'Nome do restaurante'], ['tipoCozinha', 'Tipo de cozinha', '', 'Pizzaria, churrascaria'], ['razaoSocial', 'Razão social'], ['cnpj', 'CNPJ'], ['cor', 'Cor no app', 'c']]},
  {t: 'Parte criativa', id: 'criativa', i: 'palette', q: '#db2777', f: [['cores', 'Paleta de cores', 'o'], ['fontes', 'Fontes', 'o'], ['arquivosMarca', 'Manual da marca', 'a'], ['referencias', 'Referências', 'l', 'Um link ou perfil por linha']]},
  {t: 'Conteúdo', i: 'megaphone', q: '#2563eb', f: [['tomVoz', 'Tom de voz', 'x'], ['persona', 'Público', 'x'], ['oqueNaoPostar', 'O que não postar', 'x'], ['hashtags', 'Hashtags', 'l', 'Uma por linha'], ['concorrentes', 'Concorrentes', 'l', 'Um por linha']]},
  {t: 'Redes e links', id: 'links', i: 'link', q: '#0f766e', f: [['ig', 'Instagram', '', '@perfil'], ['gmbLink', 'Google Maps', 'u'], ['ifoodUrl', 'iFood', 'u'], ['rappiUrl', 'Rappi', 'u'], ['cardapioDigitalUrl', 'Cardápio digital', 'u'],
    ['driveUrl', 'Pasta no Drive', 'u'], ['gmbCategoria', 'Categoria no Google'], ['gmbHorario', 'Horário de funcionamento'], ['igBio', 'Bio do Instagram', 'x']]},
  {t: 'Acessos e senhas', i: 'key', q: 'var(--qg)', adm: 1, f: [['senhas', '', 'o']]},
  {t: 'Contato e endereço', id: 'contato', i: 'phone', q: '#15803d', f: [['whatsapp', 'WhatsApp', 'f', '(85) 99999-0000'], ['telefone', 'Telefone', 'f', '(85) 3333-0000'], ['email', 'E-mail', 'e'], ['site', 'Site', 'u'],
    ['endereco', 'Endereço', 'w', 'Rua, número e bairro'], ['cidade', 'Cidade'], ['estado', 'Estado', '', 'CE'], ['cep', 'CEP']]},
  {t: 'Cardápio e operação', i: 'fork-knife', q: '#b45309', f: [['pratosTop', 'Pratos mais vendidos', 'l', 'Um por linha'], ['pratosAssinatura', 'Pratos assinatura', 'l', 'Um por linha'], ['ticketMedio', 'Ticket médio', '', 'R$ 60'],
    ['capacidade', 'Mesas ou lugares'], ['', 'Vende por', 'g', CL_VENDE], ['', 'Tem', 'g', CL_TEM], ['', 'Atende', 'g', CL_ATENDE]]},
  {t: 'Promoções', i: 'tag', q: '#dc2626', f: [['promocoesFixas', 'Promoções fixas', 'o'], ['happyHour', 'Happy hour', '', 'Terça a sexta, 17h às 20h'], ['fidelidade', 'Programa de fidelidade'], ['combos', 'Combos', 'l', 'Um por linha']]},
  {t: 'Datas', i: 'calendar-blank', q: '#2563eb', f: [['aniversarioRestaurante', 'Aniversário do restaurante', '', 'DD/MM/AAAA'], ['aniversariosSocios', 'Aniversário dos sócios', 'o']]},
  {t: 'Reputação', i: 'star', q: '#b45309', f: [['notaGoogle', 'Nota no Google', '', '4,8'], ['notaIfood', 'Nota no iFood', '', '4,9'], ['pontosFortes', 'Pontos fortes nas avaliações', 'x'], ['reclamacoes', 'Reclamações que se repetem', 'x']]},
  {t: 'O que funcionou', i: 'lightbulb', q: '#15803d', f: [['aprendizados', '', 'o']]},
  {t: 'Avisos', i: 'bell-simple', q: '#dc2626', f: [['avisos', '', 'o']]},
  {t: 'Anotações', i: 'note-pencil', q: 'var(--qg)', f: [['pinNote', 'Recado fixo', 'x', 'Aparece no topo da ficha'], ['notas', 'Notas livres', 'x']]},
];
/* listas de linhas: [campo, rótulo, dica, tipo] (x texto longo, p senha, n número, h código de cor); un = como contar no título quando a seção é só a lista */
const CL_O = {
  cores: {add: 'Adicionar cor', c: [['hex', 'Código', '#C8102E', 'h'], ['nome', 'Nome ou uso', 'Principal, fundo, destaque']]},
  fontes: {add: 'Adicionar fonte', c: [['nome', 'Fonte', 'Montserrat Bold'], ['uso', 'Onde usa', 'Títulos']]},
  senhas: {add: 'Adicionar acesso', un: ['acesso', 'acessos'], c: [['label', 'Onde', 'Instagram'], ['login', 'Login'], ['senha', 'Senha', '', 'p']]},
  promocoesFixas: {add: 'Adicionar promoção', c: [['nome', 'Promoção', 'Feijoada'], ['dia', 'Quando', 'Sábado'], ['preco', 'Preço', 'R$ 49,90']]},
  aniversariosSocios: {add: 'Adicionar sócio', c: [['nome', 'Sócio ou dono'], ['data', 'Aniversário', 'DD/MM']]},
  aprendizados: {add: 'Adicionar', un: ['anotação', 'anotações'], c: [['texto', 'O que funcionou', 'Feijoada na quarta sempre vende', 'x']]},
  avisos: {add: 'Adicionar aviso', un: ['aviso', 'avisos'], c: [['evento', 'Avisar sobre', 'Renovar o contrato'], ['data', 'Data', 'DD/MM/AAAA'], ['dias', 'Quantos dias antes', '7', 'n']]},
};
const CL = {ab: null, o: null};
const clTx = v => String(v ?? '').replace(/\r\n?/g, '\n').trim();
const clLs = v => (Array.isArray(v) ? v : []).map(clTx).filter(Boolean);
const clCor = v => /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : '#6366f1';
const clDig = v => String(v ?? '').replace(/\D+/g, '');
/* telefone no banco: 55 + DDD + número (igual ao antigo). null = não fecha */
const clTel = v => { const d = clDig(v); return !d ? '' : d.length === 10 || d.length === 11 ? '55' + d : (d.length === 12 || d.length === 13) && d.startsWith('55') ? d : null; };
const clTelBR = v => { const d = clDig(v).replace(/^55(?=\d{10,11}$)/, ''); return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : clTx(v); };
const clPortalUrl = s => 'https://fogoegestao.com.br/cliente/' + encodeURIComponent(s); // o portal do dono ficou no endereço antigo
const clSecs = () => CL_SEC.filter(s => !s.adm || userIsAdmin());
/* código de cor: com ou sem #, 3 ou 6 dígitos; sai #RRGGBB. null = não é código */
const clHex = v => { const m = clTx(v).match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i); return m ? '#' + (m[1].length === 3 ? [...m[1]].map(x => x + x).join('') : m[1]).toUpperCase() : null; };
/* paleta no banco: lista de textos "#C8102E Vermelho" (o app antigo guardava a lista de códigos); fontes: lista de {nome, uso} (o antigo tinha um texto só) */
const clCorParse = s => { const t = clTx(s), m = t.match(/^#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])[\s·:-]*(.*)$/i); return m ? {hex: clHex(m[1]), nome: m[2]} : {hex: '', nome: t}; };
const clCorStr = x => x.hex ? x.hex + (x.nome ? ' ' + x.nome : '') : x.nome;
const clArr = (k, c) => { const v = c[k];
  if (k === 'cores') return (Array.isArray(v) ? v : []).map(s => typeof s === 'string' ? clCorParse(s) : s);
  if (k === 'fontes' && typeof v === 'string') return clTx(v) ? [{nome: v}] : [];
  return Array.isArray(v) ? v : []; };

/* uma linha como vai pro banco: os campos da ficha limpos por cima do item antigo (o que a ficha não mostra, como a nota de uma senha, fica). Vazia = null */
function clNorm(k, x, base) {
  const o = {}, cs = CL_O[k].c;
  cs.forEach(([s, , , t]) => { const v = clTx(x[s]); o[s] = t === 'n' ? (v === '' ? 7 : Math.max(0, Math.round(+v) || 0)) : t === 'h' ? clHex(v) || '' : v; });
  if (!cs.some(([s, , , t]) => t !== 'n' && o[s])) return null;
  return base ? {...base, ...o} : k === 'aprendizados' ? {...o, data: Date.now()} : o;
}
const clLeOrig = (k, c) => clArr(k, c).map(x => x && typeof x === 'object' ? clNorm(k, x, x) : null).filter(Boolean);
function clLe(fd, k, c) {
  const rs = new Map(), orig = Array.isArray(c[k]) ? c[k] : [];
  for (const [n, v] of fd) { if (!n.startsWith(k + '.')) continue; const [, r, s] = n.split('.'); if (!rs.has(r)) rs.set(r, {}); rs.get(r)[s] = v; }
  return [...rs.values()].map(x => { const b = x._i != null ? orig[+x._i] : null; return clNorm(k, x, b && typeof b === 'object' ? b : null); }).filter(Boolean);
}

/* quadrado da cor + código: o quadrado abre o seletor do sistema e o código pode ser digitado ou colado (com ou sem #) */
const clHexIn = (n, id, v, ph) => `<span class="cl-hx"><input type="color" class="cl-pk" value="${(clHex(v) || '#ffffff').toLowerCase()}" aria-label="Escolher a cor no quadro" data-in="clPk"><input id="${id}" name="${n}" value="${esc(v)}"${ph ? ` placeholder="${esc(ph)}"` : ''} maxlength="7" autocomplete="off" spellcheck="false" autocapitalize="characters" data-in="clHx" data-ch="clHx"></span>`;
let _clN = 0;
function clLn(k, x, i) {
  const r = 'r' + ++_clN, nm = s => `${k}.${r}.${s}`;
  const sub = ([s, rot, ph, t]) => { const raw = clTx(x[s]), v = esc(raw), p = ph ? ` placeholder="${esc(ph)}"` : '';
    if (t === 'x') return `<label>${rot}<textarea name="${nm(s)}" rows="2"${p}>${v}</textarea></label>`;
    if (t === 'h') return `<div class="cl-pwl"><label for="cl-${r}">${rot}</label>${clHexIn(nm(s), 'cl-' + r, raw, ph)}</div>`;
    if (t === 'p') return `<div class="cl-pwl"><label for="cl-${r}">${rot}</label><span class="cl-pw"><input id="cl-${r}" type="password" name="${nm(s)}" value="${v}" autocomplete="off" spellcheck="false"><button type="button" class="ib" data-a="clVer" aria-label="Mostrar senha" aria-pressed="false">${ic('eye')}</button><button type="button" class="ib" data-a="clCopia" aria-label="Copiar senha">${ic('copy')}</button></span></div>`;
    return `<label>${rot}<input name="${nm(s)}" value="${v}"${t === 'n' ? ' type="number" min="0" inputmode="numeric"' : ''}${p}></label>`; };
  const quando = k === 'aprendizados' && x.data ? `<small class="cl-dt">Anotado em ${new Date(tsMs(x.data)).toLocaleDateString('pt-BR')}</small>` : '';
  return `<div class="cl-ln cl-ln-${k}" style="--n:${CL_O[k].c.length}">${i != null ? `<input type="hidden" name="${nm('_i')}" value="${i}">` : ''}${CL_O[k].c.map(sub).join('')}${quando}<button type="button" class="ib cl-x" data-a="clTira" aria-label="Tirar">${ic('trash')}</button></div>`;
}
/* manual e arquivos da marca: vão pro Storage na hora (clientes/ID/marca/) e a lista {nome, url, tipo, tam, em, por} fica em arquivosMarca, fora do Salvar */
const CL_ARQ_MAX = 100 * 1048576;
const clMB = b => b >= 1048576 ? (b / 1048576).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const clArqIc = x => /pdf/i.test(x.tipo || '') || /\.pdf$/i.test(x.nome || '') ? ['file-pdf', '#dc2626'] : /^image\//.test(x.tipo || '') ? ['image', '#2563eb'] : ['file', 'var(--qg)'];
const clArqA = (x, sub) => cmLk(x.url, clSq(...clArqIc(x)) + `<span><b class="ell">${esc(clTx(x.nome) || 'Arquivo')}</b>${sub ? `<small class="ell">${esc(sub)}</small>` : ''}</span>`, 'cl-arqa');
const clArqLi = x => `<li class="cl-arq">${clArqA(x, [x.tam ? clMB(x.tam) : '', [clTx(x.por), x.em ? new Date(tsMs(x.em)).toLocaleDateString('pt-BR') : ''].filter(Boolean).join(' em ')].filter(Boolean).join(' · '))}<button type="button" class="ib cl-x" data-a="clArqTira" data-v="${esc(x.url)}" aria-label="Apagar ${esc(clTx(x.nome))}">${ic('trash')}</button></li>`;
const clLns = (k, l) => `<div class="cl-ls" id="cl-${k}">${l.map((x, i) => x && typeof x === 'object' ? clLn(k, x, i) : '').join('')}</div><button type="button" class="bt sec cl-add" data-a="clMais" data-v="${k}">${ic('plus')}${CL_O[k].add}</button>`;

function clCampo([k, rot, t = '', dica = ''], c) {
  const ph = dica && typeof dica === 'string' ? ` placeholder="${esc(dica)}"` : '', dk = ` data-k="${k || 'g'}"`;
  if (t === 'g') return `<fieldset class="cmj-g cm-full"${dk}><legend>${rot}</legend><div class="cmj-op">${dica.map(([b, n]) => `<label><input type="checkbox" name="${b}"${c[b] ? ' checked' : ''}>${n}</label>`).join('')}</div></fieldset>`;
  if (t === 'a') return `<div class="cm-full cl-grp"${dk}><b class="cl-gl">${rot}</b><ul class="cl-arqs" id="cl-arqs">${clArr(k, c).filter(x => x?.url).map(clArqLi).join('')}</ul><label class="pg-up cl-up">${ic('upload-simple')}<b>Subir o manual da marca</b><span>PDF, imagem ou outro arquivo, até 100 MB. Arraste aqui ou toque pra escolher.</span><input type="file" class="pg-file" data-ch="clArq" multiple></label></div>`;
  if (t === 'o') return `<div class="cm-full cl-grp"${dk}>${rot ? `<b class="cl-gl">${rot}</b>` : ''}${clLns(k, clArr(k, c))}</div>`;
  if (t === 'x') return `<label class="cm-full"${dk}>${rot}<textarea name="${k}" rows="3"${ph}>${esc(clTx(c[k]))}</textarea></label>`;
  if (t === 'l') return `<label${dk}>${rot}<textarea name="${k}" rows="3"${ph}>${esc(clLs(c[k]).join('\n'))}</textarea></label>`;
  if (t === 'c') return `<div class="cl-pwl"${dk}><label for="cl-cor">${rot}</label>${clHexIn(k, 'cl-cor', clCor(c[k]).toUpperCase(), '')}</div>`;
  if (t === 'f') return `<label${dk}>${rot}<input name="${k}" type="tel" inputmode="tel" value="${esc(clTelBR(c[k]))}"${ph}></label>`;
  return `<label${t === 'w' ? ' class="cm-full"' : ''}${dk}>${rot}<input name="${k}"${t === 'e' ? ' inputmode="email"' : t === 'u' ? ' inputmode="url"' : ''} value="${esc(clTx(c[k]))}"${ph}${k === 'nome' ? ' required maxlength="120"' : ''}></label>`;
}
const clCheio = ([k, , t, dica], c) => t === 'a' ? clArr(k, c).some(x => x?.url) : t === 'g' ? dica.some(([b]) => c[b]) : t === 'o' ? clLeOrig(k, c).length > 0 : t === 'l' ? clLs(c[k]).length > 0 : t !== 'c' && clTx(c[k]) !== '';

/* o que a janela mudou em relação ao cliente de quando ela abriu (CL.o): só isso vai pro banco, pra não desfazer o que outra pessoa salvou nesse meio tempo.
   null = telefone que não fecha, código de cor que não é código ou nome vazio (calado: sem aviso, pro "Fechar sem salvar?") */
function clDif(fd, c, calado) {
  const p = {}, erro = (m, k) => { if (!calado) { toast(m, 3500, 'error'); const el = $(`#cl-fm [name="${k}"]`); if (el) { el.closest('details').open = true; el.focus(); } } return null; };
  for (const [k, rot, t, dica] of clSecs().flatMap(s => s.f)) {
    if (t === 'g') { dica.forEach(([b]) => { if (fd.has(b) !== !!c[b]) p[b] = fd.has(b); }); continue; }
    if (t === 'o') {
      if (k === 'cores') for (const [n, v] of fd) if (n.startsWith('cores.') && n.endsWith('.hex') && clTx(v) && !clHex(v)) return erro('Paleta: escreva o código da cor assim: #C8102E.', n);
      const a = clLe(fd, k, c); if (JSON.stringify(a) !== JSON.stringify(clLeOrig(k, c))) p[k] = k === 'cores' ? a.map(clCorStr) : a; continue; }
    const v = fd.get(k); if (v == null) continue;
    if (t === 'l') { const a = clLs(String(v).split('\n')); if (JSON.stringify(a) !== JSON.stringify(clLs(c[k]))) p[k] = a; continue; }
    if (t === 'c') { const h = clHex(v); if (!h) return erro(`${rot}: escreva o código assim: #C8102E.`, k); if (h.toLowerCase() !== clCor(c[k])) p[k] = h.toLowerCase(); continue; }
    if (t === 'f') { if (clDig(v) === clDig(c[k])) continue; const n = clTel(v); if (n === null) return erro(`${rot}: escreva com DDD, como ${dica}.`, k); if (n !== clTel(c[k])) p[k] = n; continue; }
    const a = clTx(v); if (a !== clTx(c[k])) p[k] = a;
  }
  if ('nome' in p && !p.nome) return erro('Dê um nome ao restaurante.', 'nome');
  return p;
}

/* topo na cor do cliente: letra branca com a cor escurecida até o contraste passar de 4,6, ou letra grafite quando a cor é clara (creme, mostarda) */
function clTom(hex) {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const lum = a => a.map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0);
  const css = a => `rgb(${a.join(' ')})`, W = [255, 255, 255], K = [0, 0, 0], c0 = rgb(clCor(String(hex).toLowerCase()));
  if ((lum(c0) + .05) / .0623 >= 7) return `--hc1:${css(mix(c0, W, .14))};--hc2:${css(mix(c0, K, .1))};--ht:#1d1d1f;--hl:#1d1d1f;--hr:rgba(0,0,0,.1);--hb:rgba(0,0,0,.07);--hb2:rgba(0,0,0,.12)`;
  let k = 0, b = c0; while (1.05 / (lum(mix(b, W, .1)) + .05) < 4.6 && k < 1) { k += .04; b = mix(c0, K, k); }
  return `--hc1:${css(mix(b, W, .1))};--hc2:${css(mix(b, K, .34))};--ht:#fff;--hl:${css(b)};--hr:rgba(255,255,255,.16);--hb:rgba(255,255,255,.16);--hb2:rgba(255,255,255,.26)`;
}

/* fonte da marca: "Montserrat Bold" vira família Montserrat com peso 700; a prévia (Aa) vem do Google Fonts e fica cinza quando a fonte não está lá */
const CL_PS = {thin: 100, extralight: 200, light: 300, regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900};
const clFam = n => { const t = clTx(n), m = t.match(/^(.+?)\s+(thin|extra ?light|light|regular|medium|semi ?bold|bold|extra ?bold|black)$/i); return m ? [m[1], CL_PS[m[2].toLowerCase().replace(' ', '')]] : [t, 400]; };
const clFamOk = f => /^[\p{L}\d ]{2,40}$/u.test(f);
const _clFo = new Map();
function clFoCarrega(n) {
  const [f, w] = clFam(n), k = f + ':' + w; if (_clFo.has(k) || !clFamOk(f)) return;
  _clFo.set(k, 'vem');
  const fim = ok => { _clFo.set(k, ok ? 'ok' : 'sem'); if (!ok) document.querySelectorAll('.cl-aa').forEach(e => { if (e.dataset.fo === k) e.classList.add('sem'); }); };
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@${w}&display=swap`;
  l.onload = () => document.fonts.load(`${w} 24px "${f}"`).then(fs => fim(fs.length > 0), () => fim(false)); l.onerror = () => fim(false);
  document.head.append(l);
}

/* resumo da esquerda: um cartão por assunto, com o quadrado na mesma cor da seção dele */
const clSq = (i, q, qi) => `<span class="cl-sq" style="--q:${q}${qi ? ';--qi:' + qi : ''}">${ic(i)}</span>`;
const clCard = (i, q, t, corpo) => `<section class="cl-c"><h4 class="cl-ch">${clSq(i, q)}${t}</h4>${corpo}</section>`;
const clVaiBt = (id, t) => `<button type="button" class="u cl-vai" data-a="clVai" data-v="${id}">${t}</button>`;
const clDue = c => (Array.isArray(c.avisos) ? c.avisos : []).map(a => { const m = String(a?.data || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); if (!m) return null;
  const d = Math.ceil((new Date(+m[3], m[2] - 1, +m[1]) - new Date().setHours(0, 0, 0, 0)) / 864e5); return d >= 0 && d <= (+a.dias || 0) ? {...a, d} : null; }).filter(Boolean);
function clCriativa(c) {
  const cs = clArr('cores', c).filter(x => x?.hex), fs = clArr('fontes', c).filter(f => clTx(f?.nome)), as = clArr('arquivosMarca', c).filter(x => x?.url);
  if (!cs.length && !fs.length && !as.length) return `<p class="cl-0">Nenhuma cor, fonte ou manual da marca ainda.</p>${clVaiBt('criativa', 'Preencher a parte criativa')}`;
  return (cs.length ? `<div class="cl-pal">${cs.map(x => `<button type="button" class="cl-sw" data-a="clHexCp" data-v="${x.hex}" title="Copiar o código" aria-label="Copiar o código ${x.hex}${x.nome ? ', ' + esc(x.nome) : ''}"><i style="background:${x.hex}"></i><b>${x.hex}</b>${x.nome ? `<small>${esc(x.nome)}</small>` : ''}</button>`).join('')}</div>` : '')
    + (fs.length ? `<div class="cl-fos">${fs.map(f => { const [fa, w] = clFam(f.nome), k = fa + ':' + w, ok = clFamOk(fa);
      return `<div class="cl-fo"><span class="cl-aa${!ok || _clFo.get(k) === 'sem' ? ' sem' : ''}" data-fo="${esc(k)}"${ok ? ` style="font-family:'${fa}',system-ui;font-weight:${w}"` : ''} aria-hidden="true">Aa</span><div><b>${esc(clTx(f.nome))}</b>${clTx(f.uso) ? `<small>${esc(clTx(f.uso))}</small>` : ''}</div></div>`; }).join('')}</div>` : '')
    + (as.length ? `<div class="cl-arqr">${as.map(x => clArqA(x, x.tam ? clMB(x.tam) : '')).join('')}</div>` : '');
}
function clCont(c) {
  const w = clTel(c.whatsapp), t = clTel(c.telefone), m = clTx(c.email), e = [clTx(c.endereco), [clTx(c.cidade), clTx(c.estado)].filter(Boolean).join('/')].filter(Boolean).join(', ');
  const mp = cmUrl(c.gmbLink) || (e ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e) : '');
  const l = [w && cmLk('https://api.whatsapp.com/send?phone=' + w, ic('whatsapp-logo') + esc(clTelBR(w))), t && `<a href="tel:+${t}">${ic('phone')}${esc(clTelBR(t))}</a>`,
    m && `<a href="mailto:${esc(m)}">${ic('envelope-simple')}${esc(m)}</a>`, e && cmLk(mp, ic('map-pin') + esc(e))].filter(Boolean);
  return l.length ? `<div class="cmj-ls">${l.join('')}</div>` : `<p class="cl-0">Nada anotado ainda.</p>${clVaiBt('contato', 'Preencher o contato')}`;
}
function clLinks(c) {
  const l = [['Instagram', cmIgUrl(c.ig), 'instagram-logo', '#d62976'], ['Google', cmUrl(c.gmbLink), 'google-logo', '#1a73e8'], ['iFood', cmUrl(c.ifoodUrl), 'fork-knife', '#ea1d2c'], ['Rappi', cmUrl(c.rappiUrl), 'fork-knife', 'var(--qg)'],
    ['Cardápio', cmUrl(c.cardapioDigitalUrl), 'list', '#0f766e'], ['Site', cmUrl(c.site), 'globe', 'var(--qg)'], ['Drive', cmUrl(c.driveUrl), 'folder', '#188038']].filter(x => x[1]);
  return l.length ? `<div class="cl-lks">${l.map(([n, u, i, q]) => cmLk(u, clSq(i, q) + `<span class="ell">${n}</span>`, 'cl-lt')).join('')}</div>` : `<p class="cl-0">Nenhum link anotado.</p>${clVaiBt('links', 'Preencher redes e links')}`;
}
function clPortal(c) {
  const s = c.slug, u = s ? clPortalUrl(s) : '', w = clTel(c.whatsapp), cont = clTx(c.nomeContato).split(' ')[0];
  const txt = `Oi${cont ? ' ' + cont : ''}, esse é o teu painel do Fogo & Gestão. Pode salvar nos favoritos, tá tudo do teu restaurante aí: ${u}`;
  return `<p class="cl-0">O dono abre no celular, sem senha, e vê os posts e os números do restaurante.</p>`
    + (s ? `<p class="cl-url">${esc(u.replace('https://', ''))}</p><div class="cl-pa"><button type="button" class="bt sec" data-a="clLink">${ic('copy')}Copiar link</button>${w ? cmLk(`https://api.whatsapp.com/send?phone=${w}&text=${encodeURIComponent(txt)}`, ic('whatsapp-logo') + 'Mandar', 'bt sec') : ''}${cmLk(u, ic('arrow-square-out') + 'Abrir', 'bt sec')}</div>`
      : `<div class="cl-pa"><button type="button" class="bt sec" data-a="clLink">${ic('link')}Criar link</button></div>`);
}

/* título da seção: "Vazio", "3 de 8" ou, quando a seção é só uma lista, quantos itens ("2 acessos"); muda enquanto a pessoa preenche */
function clSt(d) {
  const ws = [...d.querySelectorAll('[data-k]')], o = ws.length === 1 && CL_O[ws[0].dataset.k];
  const cheio = el => !!el.querySelector('.cl-arq:not(.vem)') || [...el.querySelectorAll('input[name]:not([type=hidden]),textarea')].some(i => i.type === 'checkbox' ? i.checked : i.value.trim());
  const n = o ? [...ws[0].querySelectorAll('.cl-ln')].filter(cheio).length : ws.filter(cheio).length;
  d.querySelector('summary small').textContent = !n ? 'Vazio' : o ? nn(n, ...o.un) : `${n} de ${ws.length}`;
}

function clFicha(c) {
  CL.ab = c.id; CL.o = JSON.parse(JSON.stringify(c));
  const h = cmHandle(c.ig), w = clTel(c.whatsapp), pin = clTx(c.pinNote), due = clDue(c), cores = clArr('cores', c).filter(x => x?.hex);
  const acoes = (w ? cmLk('https://api.whatsapp.com/send?phone=' + w, ic('whatsapp-logo') + 'WhatsApp', 'cl-ac') : '') + (h ? cmLk(cmIgUrl(c.ig), ic('instagram-logo') + 'Instagram', 'cl-ac') : '')
    + `<button type="button" class="cl-ac" data-a="clPost">${ic('calendar-blank')}Postagens</button><button type="button" class="cl-ac" data-a="clIa">${ic('copy')}Copiar pra IA</button>`;
  const meta = [clTx(c.tipoCozinha), [clTx(c.cidade), clTx(c.estado)].filter(Boolean).join('/'), h ? '@' + h : ''].filter(Boolean).join(' · ');
  const hero = `<header class="cl-hero">${gh(ic('storefront'), 'Clientes')}<div class="cl-hm"><span class="cl-lg">${avC(c, 92)}</span><div class="cl-nm"><h3>${esc(nomeCli(c))}</h3>${meta ? `<p>${esc(meta)}</p>` : ''}</div><nav class="cl-acs" aria-label="Atalhos do cliente">${acoes}</nav></div>`
    + (cores.length ? `<div class="cl-strip" aria-hidden="true">${cores.map(x => `<i style="background:${x.hex}"></i>`).join('')}</div>` : '') + '</header>';
  const res = (pin ? clCard('bookmark-simple', '#b45309', 'Recado fixo', `<p class="cl-pt">${esc(pin)}</p>`) : '')
    + (due.length ? clCard('bell-simple', '#dc2626', 'Avisos chegando', due.map(a => `<p class="cl-av"><b>${esc(clTx(a.evento))}</b><small>${esc(a.data)} · ${a.d ? a.d === 1 ? 'amanhã' : `em ${a.d} dias` : 'hoje'}</small></p>`).join('')) : '')
    + clCard('palette', '#db2777', 'Parte criativa', `<div id="cl-cria">${clCriativa(c)}</div>`) + clCard('phone', '#15803d', 'Contato', clCont(c)) + clCard('link', '#0f766e', 'Links', clLinks(c))
    + clCard('device-mobile', 'var(--qg)', 'Portal do cliente', `<div id="cl-portal">${clPortal(c)}</div>`);
  const secs = clSecs().map((s, i) => `<details class="cl-sec"${s.id ? ` id="cls-${s.id}"` : ''} data-in="clSt"${!i || s.f.some(f => clCheio(f, c)) ? ' open' : ''}><summary>${clSq(s.i, s.q, s.q === 'var(--hc1)' ? 'var(--ht)' : '')}<b>${s.t}</b><small></small></summary><div class="two">${s.f.map(f => clCampo(f, c)).join('')}</div></details>`).join('');
  abre(`<div class="cmj-b cl-b" style="${clTom(c.cor)}">${hero}<aside class="cmj-res" aria-label="Resumo do cliente">${res}</aside>
<div class="cmj-dir"><form class="fm cmj-fm" id="cl-fm" data-f="clficha" autocomplete="off" novalidate>${secs}</form></div></div>
<div class="cmj-f"><button type="button" class="bt sec" data-a="fecha">Fechar</button><button class="bt pri" type="submit" form="cl-fm">Salvar</button></div>`, true, 'cmmod clmod');
  document.querySelectorAll('#cl-fm .cl-sec').forEach(clSt);
  clArr('fontes', c).forEach(f => clTx(f?.nome) && clFoCarrega(f.nome));
  $('#gav').sujo = () => { const f = $('#cl-fm'); if (!f || !CL.o) return false; const d = clDif(new FormData(f), CL.o, 1); return !d || Object.keys(d).length > 0; };
}
A.clFicha = id => { const c = cliPorId(id); if (c) clFicha(c); };
SUB.clficha = async fd => {
  const c = cliPorId(CL.ab), bt = $('#gav .cmj-f .pri'); if (!c || !CL.o || bt?.disabled) return;
  const p = clDif(fd, CL.o); if (!p) return;
  if (!Object.keys(p).length) { fecha(); return toast('Nada mudou na ficha.'); }
  p.updatedAt = Date.now(); bt.disabled = true;
  try { await pjC('clientes_base').doc(c.id).update(p); } catch (e) { bt.disabled = false; return toast('Não deu para salvar. Confira a internet e tente de novo.', 3500, 'error'); }
  fecha(); toast('Ficha salva.');
};
IN.clSt = (v, el) => clSt(el);
/* o quadrado e o código andam juntos; a "Cor no app" pinta o topo na hora */
const clCorViva = el => { const h = el.name === 'cor' && clHex(el.value), b = $('#gav .cl-b'); if (h && b) b.style.cssText = clTom(h); };
IN.clPk = (v, el) => { const t = el.nextElementSibling; t.value = v.toUpperCase(); t.removeAttribute('aria-invalid'); clCorViva(t); clSt(t.closest('details')); };
IN.clHx = (v, el) => { const h = clHex(v); if (h) { el.previousElementSibling.value = h.toLowerCase(); el.removeAttribute('aria-invalid'); } clCorViva(el); clSt(el.closest('details')); };
CH.clHx = (v, el) => { const h = clHex(v); if (h) el.value = h; else if (clTx(v)) el.setAttribute('aria-invalid', 'true'); };
A.clMais = k => { const b = $('#cl-' + k); if (!b) return; b.insertAdjacentHTML('beforeend', clLn(k, {}, null)); b.lastElementChild.querySelector('input:not([type="hidden"]):not([type="color"]),textarea')?.focus(); };
A.clTira = (v, el) => { const d = el.closest('details'); el.closest('.cl-ln')?.remove(); if (d) clSt(d); };
A.clVer = (v, el) => { const i = el.parentNode.querySelector('input'), ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; el.setAttribute('aria-pressed', ver); el.setAttribute('aria-label', ver ? 'Esconder senha' : 'Mostrar senha'); };
const clCopia = (t, ok) => navigator.clipboard.writeText(t).then(() => toast(ok), () => toast('Não deu para copiar.', 3000, 'error'));
A.clCopia = (v, el) => { const s = el.parentNode.querySelector('input').value; if (s) clCopia(s, 'Senha copiada.'); };
A.clHexCp = v => clCopia(v, `Código ${v} copiado.`);
/* "Preencher" do resumo: abre a seção, rola até ela e põe o cursor no primeiro campo */
A.clVai = id => { const d = $('#cls-' + id); if (!d) return; d.open = true; d.scrollIntoView({behavior: calmo() ? 'auto' : 'smooth', block: 'start'}); d.querySelector('.two input:not([type=hidden]):not([type=color]),.two textarea,.cl-add')?.focus({preventScroll: true}); };
A.clPost = async () => {
  const id = CL.ab;
  if ($('#gav').sujo?.() && !await pjConfirmDanger({title: 'Sair sem salvar?', message: 'O que você mudou na ficha vai se perder.', cancelLabel: 'Continuar editando', confirmLabel: 'Sair sem salvar'})) return;
  A.cli(id);
};
/* link do portal: cliente sem link ganha um a partir do nome (sem repetir o de outro cliente), como o app antigo fazia */
A.clLink = async () => {
  const c = cliPorId(CL.ab); if (!c) return;
  if (c.slug) return clCopia(clPortalUrl(c.slug), 'Link copiado. Cole no WhatsApp do cliente.');
  const b = norm(nomeCli(c)).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''), usados = new Set(_bdClientes.map(x => x.slug).filter(Boolean));
  if (!b) return toast('Dê um nome ao cliente antes de criar o link.', 3000, 'error');
  let s = b; for (let n = 2; usados.has(s); n++) s = b + '-' + n;
  try { await pjC('clientes_base').doc(c.id).update({slug: s}); } catch (e) { return toast('Não deu para criar o link. Tente de novo.', 3500, 'error'); }
  const p = $('#cl-portal'); if (p) p.innerHTML = clPortal({...c, slug: s});
  toast('Link criado.');
};
/* resumo pra colar no Claude, com o que está salvo na ficha */
A.clIa = () => {
  const c = cliPorId(CL.ab); if (!c) return;
  const j = (r, v) => v ? `${r}: ${String(v).replace(/[.\s]+$/, '')}.` : '', sim = l => l.filter(([k]) => c[k]).map(([, n]) => n.toLowerCase()).join(', ');
  const onde = [clTx(c.tipoCozinha), [clTx(c.cidade), clTx(c.estado)].filter(Boolean).join('/')].filter(Boolean).join(', ');
  const deu = clLeOrig('aprendizados', c).map(a => '- ' + a.texto).join('\n'), pr = (n, u) => n + (u ? ` (${u})` : '');
  const t = [`Restaurante: ${nomeCli(c)}${onde ? ` (${onde})` : ''}.`, j('Tom de voz', clTx(c.tomVoz)), j('Público', clTx(c.persona)), j('Pratos mais vendidos', clLs(c.pratosTop).join(', ')),
    j('Pratos assinatura', clLs(c.pratosAssinatura).join(', ')), j('Ticket médio', clTx(c.ticketMedio)),
    j('Promoções fixas', clLeOrig('promocoesFixas', c).map(p => p.nome + (p.dia ? ` (${p.dia})` : '') + (p.preco ? ` por ${p.preco}` : '')).join('; ')),
    j('Combos', clLs(c.combos).join(', ')), j('Happy hour', clTx(c.happyHour)), j('Vende por', sim(CL_VENDE)), j('Atende', sim(CL_ATENDE)),
    j('Cores da marca', clLeOrig('cores', c).filter(x => x.hex).map(x => pr(x.hex, x.nome)).join(', ')), j('Fontes', clLeOrig('fontes', c).map(f => pr(f.nome, f.uso)).join(', ')), j('Manual da marca', clArr('arquivosMarca', c).filter(x => x?.url).map(x => pr(clTx(x.nome), x.url)).join(', ')),
    j('Hashtags', clLs(c.hashtags).map(x => x.startsWith('#') ? x : '#' + x).join(' ')), deu && 'O que funciona com esse cliente:\n' + deu, j('Não postar', clTx(c.oqueNaoPostar))].filter(Boolean).join('\n');
  clCopia(t, 'Resumo copiado. Cole no Claude.');
};

/* manual da marca: sobe na hora, com o andamento na linha; o banco ganha o item com arrayUnion (não pisa em quem enviou junto) */
const clArqViva = c => { const r = $('#cl-cria'); if (r) r.innerHTML = clCriativa(c); const d = $('#cls-criativa'); if (d) clSt(d); };
async function clSobe(fs) {
  const c = cliPorId(CL.ab), ul = $('#cl-arqs'); if (!c || !ul) return;
  for (const f of fs) {
    if (f.size > CL_ARQ_MAX) { toast(`${f.name} passa de 100 MB. Mande um menor ou ponha o link do Drive em Redes e links.`, 4500, 'error'); continue; }
    const li = document.createElement('li'); li.className = 'cl-arq vem';
    li.innerHTML = `<span class="cl-arqa">${clSq('upload-simple', 'var(--qg)')}<span><b class="ell">${esc(f.name)}</b><small>Enviando 0%…</small></span></span>`; ul.append(li);
    const pc = li.querySelector('small'); let url = '';
    try {
      await ensureFirebaseStorage();
      const safe = f.name.replace(/[^\w.\-]/g, '_') || 'arquivo';
      const t = firebase.storage().ref().child(`clientes/${c.id}/marca/${Date.now()}_${safe}`)
        .put(f, {contentType: f.type || 'application/octet-stream', contentDisposition: `inline; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(f.name)}`});
      t.on('state_changed', x => { pc.textContent = `Enviando ${Math.round(x.bytesTransferred / (x.totalBytes || 1) * 100)}%…`; });
      await t; url = await t.snapshot.ref.getDownloadURL();
      const x = {nome: f.name, url, tipo: f.type || '', tam: f.size, em: Date.now(), por: pjGetFirstName()};
      await pjC('clientes_base').doc(c.id).update({arquivosMarca: firebase.firestore.FieldValue.arrayUnion(x), updatedAt: Date.now()});
      c.arquivosMarca = [...clArr('arquivosMarca', c).filter(y => y?.url !== url), x];
      li.outerHTML = clArqLi(x); toast(`${f.name} ficou na ficha.`);
    } catch (e) { li.remove(); if (url) _pjDeleteStorageFile(url); toast(`${f.name} não subiu. Confira a internet e tente de novo.`, 4000, 'error'); }
  }
  clArqViva(c);
}
CH.clArq = (v, el) => { const fs = [...el.files]; el.value = ''; if (fs.length) clSobe(fs); };
A.clArqTira = async (u, el) => {
  const c = cliPorId(CL.ab), x = c && clArr('arquivosMarca', c).find(y => y?.url === u); if (!x) return;
  if (!await pjConfirmDanger({title: 'Apagar o arquivo?', message: `${clTx(x.nome)} sai da ficha e é apagado. Não dá pra desfazer.`, cancelLabel: 'Manter', confirmLabel: 'Apagar'})) return;
  try { await pjC('clientes_base').doc(c.id).update({arquivosMarca: firebase.firestore.FieldValue.arrayRemove(x), updatedAt: Date.now()}); }
  catch (e) { return toast('Não deu para apagar. Confira a internet e tente de novo.', 3500, 'error'); }
  _pjDeleteStorageFile(u); c.arquivosMarca = clArr('arquivosMarca', c).filter(y => y?.url !== u);
  el.closest('.cl-arq')?.remove(); clArqViva(c); toast('Arquivo apagado.');
};
const clZona = e => e.dataTransfer?.types?.includes('Files') && e.target.closest?.('#gav .cl-up');
document.addEventListener('dragover', e => { const z = clZona(e); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('dragleave', e => { const z = clZona(e); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
document.addEventListener('drop', e => { const z = clZona(e); if (!z) return; e.preventDefault(); z.classList.remove('over'); if (e.dataTransfer.files.length) clSobe([...e.dataTransfer.files]); });
