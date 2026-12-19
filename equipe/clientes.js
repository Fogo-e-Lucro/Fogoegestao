/* Clientes: os cadastrados, com a saúde do Hoje (hjSaude), a pauta do mês e o próximo post.
   A linha abre a ficha do cliente (os campos do app antigo em clientes_base) e o Postagens da ponta leva pro calendário dele.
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

/* ===== ficha do cliente: a janela da ficha do lead (cmmod e peças cmj- do comercial.js) =====
   Campo: [nome no banco, rótulo, tipo, dica]. Tipos: '' texto, w texto largo, x texto longo, l lista (um por linha), f telefone, e e-mail, u link,
   c cor, g grupo de marcar (dica = [[campo, nome], ...]) e o linhas (CL_O). O terceiro item da seção marca a que só administrador vê. */
const CL_VENDE = [['modSalao', 'Salão'], ['modDelivery', 'Delivery'], ['modDrive', 'Drive-thru'], ['modReserva', 'Reserva']];
const CL_TEM = [['estacionamento', 'Estacionamento'], ['petFriendly', 'Aceita pet'], ['ar', 'Ar-condicionado'], ['acessivel', 'Acessível']];
const CL_ATENDE = [['vegano', 'Vegano'], ['vegetariano', 'Vegetariano'], ['semGluten', 'Sem glúten'], ['semLactose', 'Sem lactose'], ['kids', 'Opções kids']];
const CL_SEC = [
  ['Identificação', [['nome', 'Nome do restaurante'], ['tipoCozinha', 'Tipo de cozinha', '', 'Pizzaria, churrascaria'], ['razaoSocial', 'Razão social'], ['cnpj', 'CNPJ'], ['cor', 'Cor no app', 'c']]],
  ['Contato e endereço', [['whatsapp', 'WhatsApp', 'f', '(85) 99999-0000'], ['telefone', 'Telefone', 'f', '(85) 3333-0000'], ['email', 'E-mail', 'e'], ['site', 'Site', 'u'],
    ['endereco', 'Endereço', 'w', 'Rua, número e bairro'], ['cidade', 'Cidade'], ['estado', 'Estado', '', 'CE'], ['cep', 'CEP']]],
  ['Redes e links', [['ig', 'Instagram', '', '@perfil'], ['gmbLink', 'Google Maps', 'u'], ['ifoodUrl', 'iFood', 'u'], ['rappiUrl', 'Rappi', 'u'], ['cardapioDigitalUrl', 'Cardápio digital', 'u'],
    ['driveUrl', 'Pasta no Drive', 'u'], ['gmbCategoria', 'Categoria no Google'], ['gmbHorario', 'Horário de funcionamento'], ['igBio', 'Bio do Instagram', 'x']]],
  ['Acessos e senhas', [['senhas', '', 'o']], 1],
  ['Marca e conteúdo', [['tomVoz', 'Tom de voz', 'x'], ['persona', 'Público', 'x'], ['oqueNaoPostar', 'O que não postar', 'x'], ['hashtags', 'Hashtags', 'l', 'Uma por linha'],
    ['cores', 'Cores da marca', 'l', 'Uma por linha'], ['fontes', 'Fontes da marca'], ['referencias', 'Referências', 'l', 'Uma por linha'], ['concorrentes', 'Concorrentes', 'l', 'Um por linha']]],
  ['Cardápio e operação', [['pratosTop', 'Pratos mais vendidos', 'l', 'Um por linha'], ['pratosAssinatura', 'Pratos assinatura', 'l', 'Um por linha'], ['ticketMedio', 'Ticket médio', '', 'R$ 60'],
    ['capacidade', 'Mesas ou lugares'], ['', 'Vende por', 'g', CL_VENDE], ['', 'Tem', 'g', CL_TEM], ['', 'Atende', 'g', CL_ATENDE]]],
  ['Promoções', [['promocoesFixas', '', 'o'], ['happyHour', 'Happy hour', '', 'Terça a sexta, 17h às 20h'], ['fidelidade', 'Programa de fidelidade'], ['combos', 'Combos', 'l', 'Um por linha']]],
  ['Datas', [['aniversarioRestaurante', 'Aniversário do restaurante', '', 'DD/MM/AAAA'], ['aniversariosSocios', '', 'o']]],
  ['Reputação', [['notaGoogle', 'Nota no Google', '', '4,8'], ['notaIfood', 'Nota no iFood', '', '4,9'], ['pontosFortes', 'Pontos fortes nas avaliações', 'x'], ['reclamacoes', 'Reclamações que se repetem', 'x']]],
  ['O que funcionou', [['aprendizados', '', 'o']]],
  ['Avisos', [['avisos', '', 'o']]],
  ['Anotações', [['pinNote', 'Recado fixo', 'x', 'Aparece no topo da ficha'], ['notas', 'Notas livres', 'x']]],
];
/* listas de linhas: [campo, rótulo, dica, tipo] (x texto longo, p senha, n número) */
const CL_O = {
  senhas: {add: 'Adicionar acesso', c: [['label', 'Onde', 'Instagram'], ['login', 'Login'], ['senha', 'Senha', '', 'p']]},
  promocoesFixas: {add: 'Adicionar promoção', c: [['nome', 'Promoção', 'Feijoada'], ['dia', 'Quando', 'Sábado'], ['preco', 'Preço', 'R$ 49,90']]},
  aniversariosSocios: {add: 'Adicionar sócio', c: [['nome', 'Sócio ou dono'], ['data', 'Aniversário', 'DD/MM']]},
  aprendizados: {add: 'Adicionar', c: [['texto', 'O que funcionou', 'Feijoada na quarta sempre vende', 'x']]},
  avisos: {add: 'Adicionar aviso', c: [['evento', 'Avisar sobre', 'Renovar o contrato'], ['data', 'Data', 'DD/MM/AAAA'], ['dias', 'Quantos dias antes', '7', 'n']]},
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
const clSecs = () => CL_SEC.filter(s => !s[2] || userIsAdmin());

/* uma linha como vai pro banco: os campos da ficha limpos por cima do item antigo (o que a ficha não mostra, como a nota de uma senha, fica). Vazia = null */
function clNorm(k, x, base) {
  const o = {}, cs = CL_O[k].c;
  cs.forEach(([s, , , t]) => { const v = clTx(x[s]); o[s] = t === 'n' ? (v === '' ? 7 : Math.max(0, Math.round(+v) || 0)) : v; });
  if (!cs.some(([s, , , t]) => t !== 'n' && o[s])) return null;
  return base ? {...base, ...o} : k === 'aprendizados' ? {...o, data: Date.now()} : o;
}
const clLeOrig = (k, c) => (Array.isArray(c[k]) ? c[k] : []).map(x => x && typeof x === 'object' ? clNorm(k, x, x) : null).filter(Boolean);
function clLe(fd, k, c) {
  const rs = new Map(), orig = Array.isArray(c[k]) ? c[k] : [];
  for (const [n, v] of fd) { if (!n.startsWith(k + '.')) continue; const [, r, s] = n.split('.'); if (!rs.has(r)) rs.set(r, {}); rs.get(r)[s] = v; }
  return [...rs.values()].map(x => { const b = x._i != null ? orig[+x._i] : null; return clNorm(k, x, b && typeof b === 'object' ? b : null); }).filter(Boolean);
}

let _clN = 0;
function clLn(k, x, i) {
  const r = 'r' + ++_clN, nm = s => `${k}.${r}.${s}`;
  const sub = ([s, rot, ph, t]) => { const v = esc(clTx(x[s])), p = ph ? ` placeholder="${esc(ph)}"` : '';
    if (t === 'x') return `<label>${rot}<textarea name="${nm(s)}" rows="2"${p}>${v}</textarea></label>`;
    if (t === 'p') return `<div class="cl-pwl"><label for="cl-${r}">${rot}</label><span class="cl-pw"><input id="cl-${r}" type="password" name="${nm(s)}" value="${v}" autocomplete="off" spellcheck="false"><button type="button" class="ib" data-a="clVer" aria-label="Mostrar senha" aria-pressed="false">${ic('eye')}</button><button type="button" class="ib" data-a="clCopia" aria-label="Copiar senha">${ic('copy')}</button></span></div>`;
    return `<label>${rot}<input name="${nm(s)}" value="${v}"${t === 'n' ? ' type="number" min="0" inputmode="numeric"' : ''}${p}></label>`; };
  const quando = k === 'aprendizados' && x.data ? `<small class="cl-dt">Anotado em ${new Date(tsMs(x.data)).toLocaleDateString('pt-BR')}</small>` : '';
  return `<div class="cl-ln" style="--n:${CL_O[k].c.length}">${i != null ? `<input type="hidden" name="${nm('_i')}" value="${i}">` : ''}${CL_O[k].c.map(sub).join('')}${quando}<button type="button" class="ib cl-x" data-a="clTira" aria-label="Tirar">${ic('trash')}</button></div>`;
}
const clLns = (k, l) => `<div class="cl-ls" id="cl-${k}">${(Array.isArray(l) ? l : []).map((x, i) => x && typeof x === 'object' ? clLn(k, x, i) : '').join('')}</div><button type="button" class="bt sec cl-add" data-a="clMais" data-v="${k}">${ic('plus')}${CL_O[k].add}</button>`;

function clCampo([k, rot, t = '', dica = ''], c) {
  const ph = dica && typeof dica === 'string' ? ` placeholder="${esc(dica)}"` : '';
  if (t === 'g') return `<fieldset class="cmj-g cm-full"><legend>${rot}</legend><div class="cmj-op">${dica.map(([b, n]) => `<label><input type="checkbox" name="${b}"${c[b] ? ' checked' : ''}>${n}</label>`).join('')}</div></fieldset>`;
  if (t === 'o') return `<div class="cm-full">${clLns(k, c[k])}</div>`;
  if (t === 'x') return `<label class="cm-full">${rot}<textarea name="${k}" rows="3"${ph}>${esc(clTx(c[k]))}</textarea></label>`;
  if (t === 'l') return `<label>${rot}<textarea name="${k}" rows="3"${ph}>${esc(clLs(c[k]).join('\n'))}</textarea></label>`;
  if (t === 'c') return `<label>${rot}<input type="color" name="${k}" value="${clCor(c[k])}"></label>`;
  if (t === 'f') return `<label>${rot}<input name="${k}" type="tel" inputmode="tel" value="${esc(clTelBR(c[k]))}"${ph}></label>`;
  return `<label${t === 'w' ? ' class="cm-full"' : ''}>${rot}<input name="${k}"${t === 'e' ? ' inputmode="email"' : t === 'u' ? ' inputmode="url"' : ''} value="${esc(clTx(c[k]))}"${ph}${k === 'nome' ? ' required maxlength="120"' : ''}></label>`;
}
const clCheio = ([k, , t, dica], c) => t === 'g' ? dica.some(([b]) => c[b]) : t === 'o' ? clLeOrig(k, c).length > 0 : t === 'l' ? clLs(c[k]).length > 0 : t !== 'c' && clTx(c[k]) !== '';

/* o que a janela mudou em relação ao cliente de quando ela abriu (CL.o): só isso vai pro banco, pra não desfazer o que outra pessoa salvou nesse meio tempo.
   null = telefone que não fecha ou nome vazio (calado: sem aviso, pro "Fechar sem salvar?") */
function clDif(fd, c, calado) {
  const p = {}, erro = (m, k) => { if (!calado) { toast(m, 3500, 'error'); $(`#cl-fm [name="${k}"]`)?.focus(); } return null; };
  for (const [k, rot, t, dica] of clSecs().flatMap(s => s[1])) {
    if (t === 'g') { dica.forEach(([b]) => { if (fd.has(b) !== !!c[b]) p[b] = fd.has(b); }); continue; }
    if (t === 'o') { const a = clLe(fd, k, c); if (JSON.stringify(a) !== JSON.stringify(clLeOrig(k, c))) p[k] = a; continue; }
    const v = fd.get(k); if (v == null) continue;
    if (t === 'l') { const a = clLs(String(v).split('\n')); if (JSON.stringify(a) !== JSON.stringify(clLs(c[k]))) p[k] = a; continue; }
    if (t === 'c') { if (String(v).toLowerCase() !== clCor(c[k])) p[k] = String(v).toLowerCase(); continue; }
    if (t === 'f') { if (clDig(v) === clDig(c[k])) continue; const n = clTel(v); if (n === null) return erro(`${rot}: escreva com DDD, como ${dica}.`, k); if (n !== clTel(c[k])) p[k] = n; continue; }
    const a = clTx(v); if (a !== clTx(c[k])) p[k] = a;
  }
  if ('nome' in p && !p.nome) return erro('Dê um nome ao restaurante.', 'nome');
  return p;
}

/* resumo da esquerda */
const clDue = c => (Array.isArray(c.avisos) ? c.avisos : []).filter(a => { const m = String(a?.data || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); if (!m) return false;
  const d = Math.ceil((new Date(+m[3], m[2] - 1, +m[1]) - new Date().setHours(0, 0, 0, 0)) / 864e5); return d >= 0 && d <= (+a.dias || 0); });
function clCont(c) {
  const w = clTel(c.whatsapp), t = clTel(c.telefone), m = clTx(c.email), e = [clTx(c.endereco), [clTx(c.cidade), clTx(c.estado)].filter(Boolean).join('/')].filter(Boolean).join(', ');
  const mp = cmUrl(c.gmbLink) || (e ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e) : '');
  const l = [w && cmLk('https://api.whatsapp.com/send?phone=' + w, ic('whatsapp-logo') + esc(clTelBR(w))), t && `<a href="tel:+${t}">${ic('phone')}${esc(clTelBR(t))}</a>`,
    m && `<a href="mailto:${esc(m)}">${ic('envelope-simple')}${esc(m)}</a>`, e && cmLk(mp, ic('map-pin') + esc(e))].filter(Boolean);
  return `<small>${ic('phone')}Contato</small>${l.length ? `<div class="cmj-ls">${l.join('')}</div>` : '<p class="cmj-0">Nada anotado ainda. Preencha em Contato e endereço.</p>'}`;
}
function clLinks(c) {
  const l = [['Instagram', cmIgUrl(c.ig), 'instagram-logo'], ['Google', cmUrl(c.gmbLink), 'google-logo'], ['iFood', cmUrl(c.ifoodUrl), 'fork-knife'], ['Rappi', cmUrl(c.rappiUrl), 'fork-knife'],
    ['Cardápio', cmUrl(c.cardapioDigitalUrl), 'list'], ['Site', cmUrl(c.site), 'globe'], ['Drive', cmUrl(c.driveUrl), 'folder']].filter(x => x[1]);
  return `<small>${ic('link')}Links</small>${l.length ? `<div>${l.map(([n, u, i]) => cmLk(u, ic(i) + n, 'cmj-ig')).join('')}</div>` : '<p class="cmj-0">Nenhum link ainda. Preencha em Redes e links.</p>'}`;
}
function clPortal(c) {
  const s = c.slug, u = s ? clPortalUrl(s) : '', w = clTel(c.whatsapp), cont = clTx(c.nomeContato).split(' ')[0];
  const txt = `Oi${cont ? ' ' + cont : ''}, esse é o teu painel do Fogo & Gestão. Pode salvar nos favoritos, tá tudo do teu restaurante aí: ${u}`;
  return `<small>${ic('device-mobile')}Portal do cliente</small><p class="cmj-0">O dono abre no celular, sem senha, e vê os posts e os números do restaurante.</p>`
    + (s ? `<p class="cl-url">${esc(u.replace('https://', ''))}</p><div class="cl-pa"><button type="button" class="bt sec" data-a="clLink">${ic('copy')}Copiar link</button>${w ? cmLk(`https://api.whatsapp.com/send?phone=${w}&text=${encodeURIComponent(txt)}`, ic('whatsapp-logo') + 'Mandar', 'bt sec') : ''}${cmLk(u, ic('arrow-square-out') + 'Abrir', 'bt sec')}</div>`
      : `<div class="cl-pa"><button type="button" class="bt sec" data-a="clLink">${ic('link')}Criar link</button></div>`);
}

function clFicha(c) {
  CL.ab = c.id; CL.o = JSON.parse(JSON.stringify(c));
  const h = cmHandle(c.ig), w = clTel(c.whatsapp), pin = clTx(c.pinNote), due = clDue(c);
  const acoes = (w ? `<a class="bt tm-wa" data-a="wa" href="https://api.whatsapp.com/send?phone=${w}" target="_blank" rel="noopener">${ic('whatsapp-logo')}WhatsApp</a>` : '')
    + (h ? cmLk(cmIgUrl(c.ig), `${ic('instagram-logo')}Instagram`, 'bt sec') : '')
    + `<button type="button" class="bt sec" data-a="clPost">${ic('calendar-blank')}Postagens</button><button type="button" class="bt sec" data-a="clIa">${ic('copy')}Copiar pra IA</button>`;
  const meta = [clTx(c.tipoCozinha), [clTx(c.cidade), clTx(c.estado)].filter(Boolean).join('/'), h ? '@' + h : ''].filter(Boolean).join(' · ');
  const secs = clSecs().map(([t, fs], i) => `<details class="cmj-sec"${!i || fs.some(f => clCheio(f, c)) ? ' open' : ''}><summary>${t}</summary><div class="two">${fs.map(f => clCampo(f, c)).join('')}</div></details>`).join('');
  abre(`<div class="cmj-h">${gh(ic('storefront'), 'Clientes')}
<div class="cmj-t"><div class="cl-tt">${avC(c, 56)}<div><h3>${esc(nomeCli(c))}</h3>${meta ? `<p class="meta">${esc(meta)}</p>` : ''}</div></div><div class="cmj-ac">${acoes}</div></div></div>
<div class="cmj-b"><aside class="cmj-res" aria-label="Resumo do cliente">${pin ? `<div class="cmj-c cl-pin"><small>${ic('bookmark-simple')}Recado fixo</small><p class="cmj-p">${esc(pin)}</p></div>` : ''}${due.length ? `<div class="cmj-c cl-due"><small>${ic('bell-simple')}Avisos chegando</small>${due.map(a => `<p class="cmj-p">${esc(clTx(a.evento))} em ${esc(a.data)}</p>`).join('')}</div>` : ''}<div class="cmj-c">${clCont(c)}</div><div class="cmj-c">${clLinks(c)}</div><div class="cmj-c" id="cl-portal">${clPortal(c)}</div></aside>
<div class="cmj-dir"><form class="fm cmj-fm" id="cl-fm" data-f="clficha" autocomplete="off" novalidate>${secs}</form></div></div>
<div class="cmj-f"><button type="button" class="bt sec" data-a="fecha">Fechar</button><button class="bt pri" type="submit" form="cl-fm">Salvar</button></div>`, true, 'cmmod clmod');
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
A.clMais = k => { const b = $('#cl-' + k); if (!b) return; b.insertAdjacentHTML('beforeend', clLn(k, {}, null)); b.lastElementChild.querySelector('input:not([type="hidden"]),textarea')?.focus(); };
A.clTira = (v, el) => el.closest('.cl-ln')?.remove();
A.clVer = (v, el) => { const i = el.parentNode.querySelector('input'), ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; el.setAttribute('aria-pressed', ver); el.setAttribute('aria-label', ver ? 'Esconder senha' : 'Mostrar senha'); };
const clCopia = (t, ok) => navigator.clipboard.writeText(t).then(() => toast(ok), () => toast('Não deu para copiar.', 3000, 'error'));
A.clCopia = (v, el) => { const s = el.parentNode.querySelector('input').value; if (s) clCopia(s, 'Senha copiada.'); };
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
  const deu = clLeOrig('aprendizados', c).map(a => '- ' + a.texto).join('\n');
  const t = [`Restaurante: ${nomeCli(c)}${onde ? ` (${onde})` : ''}.`, j('Tom de voz', clTx(c.tomVoz)), j('Público', clTx(c.persona)), j('Pratos mais vendidos', clLs(c.pratosTop).join(', ')),
    j('Pratos assinatura', clLs(c.pratosAssinatura).join(', ')), j('Ticket médio', clTx(c.ticketMedio)),
    j('Promoções fixas', clLeOrig('promocoesFixas', c).map(p => p.nome + (p.dia ? ` (${p.dia})` : '') + (p.preco ? ` por ${p.preco}` : '')).join('; ')),
    j('Combos', clLs(c.combos).join(', ')), j('Happy hour', clTx(c.happyHour)), j('Vende por', sim(CL_VENDE)), j('Atende', sim(CL_ATENDE)),
    j('Hashtags', clLs(c.hashtags).map(x => x.startsWith('#') ? x : '#' + x).join(' ')), deu && 'O que funciona com esse cliente:\n' + deu, j('Não postar', clTx(c.oqueNaoPostar))].filter(Boolean).join('\n');
  clCopia(t, 'Resumo copiado. Cole no Claude.');
};
