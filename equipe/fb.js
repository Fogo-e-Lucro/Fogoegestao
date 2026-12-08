/* fb.js: mesma conexão do F&G atual (copiada por script). */
firebase.initializeApp({
  apiKey: "AIzaSyCw4-YvSGt-WsXEt32H32AAAL-JloLeBlw",
  authDomain: "calendario-cd198.firebaseapp.com",
  projectId: "calendario-cd198",
  storageBucket: "calendario-cd198.firebasestorage.app",
  messagingSenderId: "1090026966194",
  appId: "1:1090026966194:web:764b477c8dba37b4fb4dab"
});
const _db = firebase.firestore();
const _auth = firebase.auth();
// Cópia dos dados no aparelho, como no app antigo: abre com o que já baixou e atualiza em seguida.
// Sem suporte (aba privada, outra aba presa) segue sem a cópia, baixando tudo como antes.
_db.enablePersistence({synchronizeTabs: true}).catch(e => console.warn('[pj] cópia local', e.code));
