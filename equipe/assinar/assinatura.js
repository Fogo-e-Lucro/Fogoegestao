const quadro = document.getElementById('assinatura');
const situacao = document.getElementById('situacao');
const tentar = document.getElementById('tentar');
const convite = /^#(teste\/)?([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.exec(location.hash);
const ambiente = convite?.[1] ? 'https://sandbox.app.zapsign.com.br' : 'https://app.zapsign.com.br';
let espera;
let ultimoEvento = 0;

function informar(mensagem) {
  situacao.textContent = mensagem;
  situacao.hidden = !mensagem;
}

function abrir() {
  ultimoEvento = 0;
  tentar.hidden = true;
  informar('Carregando o contrato.');
  quadro.hidden = false;
  quadro.src = `${ambiente}/verificar/${convite[2]}`;
  clearTimeout(espera);
  espera = setTimeout(() => {
    informar('O contrato está demorando para abrir.');
    tentar.hidden = false;
  }, 20000);
}

window.addEventListener('message', evento => {
  if (evento.origin !== ambiente || evento.source !== quadro.contentWindow) return;
  const etapas = ['zs-doc-loaded', 'zs-doc-signed', 'zs-signed-file-ready'];
  const atual = etapas.indexOf(evento.data) + 1;
  if (atual <= ultimoEvento) return;
  ultimoEvento = atual;
  clearTimeout(espera);
  tentar.hidden = true;
  informar([
    'Leia o PDF e siga as etapas para confirmar a assinatura.',
    'Sua assinatura foi registrada.',
    'O PDF assinado está disponível para baixar abaixo.'
  ][atual - 1]);
});

if (convite) {
  document.getElementById('teste').hidden = !convite[1];
  tentar.addEventListener('click', abrir);
  abrir();
} else {
  informar('O link está incompleto. Peça outro link à pessoa que enviou o contrato.');
}

window.addEventListener('hashchange', () => location.reload());
