import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json' assert { type: 'json' };

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const quotes = [
  { text: "A gratidão é a memória do coração.", author: "Antístenes" },
  { text: "A gratidão é o único tesouro dos humildes.", author: "William Shakespeare" },
  { text: "Não há no mundo exagero mais belo que a gratidão.", author: "Carlos Fábio Vieira Coutinho" },
  { text: "A gratidão é um fruto de grande cultura; não se encontra entre gente vulgar.", author: "Samuel Johnson" },
  { text: "A gratidão da maioria dos homens não passa de um desejo secreto de receber maiores favores.", author: "La Rochefoucauld" },
  { text: "Todo o nosso descontentamento por aquilo que nos falta procede da nossa falta de gratidão por aquilo que temos.", author: "Daniel Defoe" },
  { text: "A gratidão desbloqueia a abundância da vida. Ela torna o que temos em suficiente, e mais.", author: "Melody Beattie" },
  { text: "As pessoas felizes lembram o passado com gratidão, alegram-se com o presente e encaram o futuro sem medo.", author: "Epicuro" },
  { text: "A gratidão perfuma as grandes almas e azeda as almas pequenas.", author: "Honoré De Balzac" },
  { text: "A gratidão é a virtude das almas nobres.", author: "Ditado Popular" },
  { text: "Às vezes ouço passar o vento; e só de ouvir o vento passar, vale a pena ter nascido.", author: "Fernando Pessoa" },
  { text: "Expresse gratidão com palavras e atitudes. Sua vida mudará muito de modo positivo.", author: "Masaharu Taniguchi" },
  { text: "Ao lado da humildade, há outra virtude que eleva o espírito e traz felicidade: é a gratidão.", author: "Luís Roberto Barroso" },
  { text: "A gratidão é o sinal de almas nobres.", author: "Esopo" },
  { text: "O quão feliz é uma pessoa depende da profundidade de sua gratidão.", author: "John Miller" },
  { text: "Sentir gratidão e não expressá-la é como embrulhar um presente e não entregá-lo.", author: "William Arthur Ward" },
  { text: "A gratidão transforma o que temos em suficiente.", author: "Anônimo" },
  { text: "Quem acolhe um benefício com gratidão, paga a primeira prestação da sua dívida.", author: "Sêneca" },
  { text: "A gratidão é a forma mais requintada de cortesia.", author: "Jacques Maritain" },
  { text: "Não são as pessoas felizes que são gratas; são as pessoas gratas que são felizes.", author: "Francis Bacon" },
  { text: "A gratidão é a mais linda flor que brota da alma.", author: "Henry Ward Beecher" },
  { text: "Um coração grato é o início de todas as virtudes.", author: "Cícero" },
  { text: "A gratidão não é apenas a maior das virtudes, mas a mãe de todas as outras.", author: "Cícero" },
  { text: "Nenhum dever é mais urgente do que o de agradecer.", author: "Ambrósio de Milão" },
  { text: "Se a única oração que você disser em toda a sua vida for 'obrigado', isso será suficiente.", author: "Meister Eckhart" },
  { text: "A gratidão é o vinho da alma. Vá em frente. Fique bêbado.", author: "Rumi" },
  { text: "O coração que agradece é sempre jovem.", author: "Provérbio Grego" },
  { text: "A raiz de todo bem repousa no solo da gratidão.", author: "Dalai Lama" },
  { text: "A gratidão traz sentido ao nosso passado, traz paz para o hoje e cria uma visão para o amanhã.", author: "Melody Beattie" },
  { text: "Agradeço por tudo o que recebi e por tudo o que ainda está por vir.", author: "Provérbio Hindu" },
  { text: "A gratidão é a riqueza do coração.", author: "Provérbio Italiano" },
  { text: "Ser grato é reconhecer que a vida é um presente.", author: "Anônimo" },
  { text: "O agradecimento é a memória do coração.", author: "Provérbio Francês" },
  { text: "A gratidão é um ímã para coisas boas.", author: "Anônimo" },
  { text: "Nada é mais honroso do que um coração agradecido.", author: "Sêneca" },
  { text: "A gratidão é o paraíso dos olhos.", author: "Dante Alighieri" },
  { text: "Cultive o hábito de ser grato por todas as coisas boas que chegam a você.", author: "Ralph Waldo Emerson" },
  { text: "A gratidão é a música que a alma canta.", author: "Anônimo" },
  { text: "Ser grato é encontrar alegria nas pequenas coisas.", author: "Anônimo" },
  { text: "O homem que não é grato não é um homem.", author: "Ditado Judeu" },
  { text: "A gratidão encurta a distância entre nós e o divino.", author: "Anônimo" },
  { text: "A gratidão é a luz que ilumina o caminho da felicidade.", author: "Anônimo" },
  { text: "Agradecer é a arte de atrair coisas boas.", author: "Anônimo" },
  { text: "A gratidão faz a vida florescer.", author: "Anônimo" },
  { text: "O reconhecimento é a base da amizade.", author: "Anônimo" },
  { text: "Ser grato é ver a beleza em cada detalhe.", author: "Anônimo" },
  { text: "A gratidão é a chave que abre todas as portas.", author: "Anônimo" },
  { text: "O coração grato é um imã de milagres.", author: "Anônimo" },
  { text: "Agradeça pelo sol, pela chuva e pelo vento.", author: "Anônimo" },
  { text: "A gratidão é a linguagem universal do amor.", author: "Anônimo" },
  { text: "Um simples obrigado pode mudar o dia de alguém.", author: "Anônimo" },
  { text: "A gratidão é o perfume da alma.", author: "Anônimo" },
  { text: "Seja grato pelo que você tem enquanto trabalha pelo que você quer.", author: "Helen Keller" },
  { text: "A gratidão é o combustível da alma.", author: "Anônimo" },
  { text: "Agradecer é transbordar amor.", author: "Anônimo" },
  { text: "A gratidão é a semente da paz.", author: "Anônimo" },
  { text: "Onde há gratidão, há felicidade.", author: "Anônimo" },
  { text: "A gratidão é a ponte para a abundância.", author: "Anônimo" },
  { text: "Agradecer é reconhecer a mão de Deus em tudo.", author: "Anônimo" },
  { text: "A gratidão é o sorriso da alma.", author: "Anônimo" },
  { text: "Ser grato é viver com leveza.", author: "Anônimo" },
  { text: "A gratidão é o segredo da prosperidade.", author: "Anônimo" },
  { text: "Agradeça até pelas dificuldades, elas trazem crescimento.", author: "Anônimo" },
  { text: "A gratidão é a harmonia do universo.", author: "Anônimo" },
  { text: "O coração grato é um jardim sempre florido.", author: "Anônimo" },
  { text: "A gratidão é o eco da bondade.", author: "Anônimo" },
  { text: "Ser grato é transformar obstáculos em degraus.", author: "Anônimo" },
  { text: "A gratidão é a pauta do meu viver.", author: "Anônimo" },
  { text: "Agradecer é uma oração sem palavras.", author: "Anônimo" },
  { text: "A gratidão é a base da resiliência.", author: "Anônimo" },
  { text: "O espírito de gratidão é o espírito de alegria.", author: "Anônimo" },
  { text: "A gratidão é a maior riqueza que podemos possuir.", author: "Anônimo" },
  { text: "Agradecer é celebrar a vida.", author: "Anônimo" },
  { text: "A gratidão é a cura para a alma cansada.", author: "Anônimo" },
  { text: "Ser grato é abraçar o presente.", author: "Anônimo" },
  { text: "A gratidão é a essência da sabedoria.", author: "Anônimo" },
  { text: "O reconhecimento é a colheita da gratidão.", author: "Anônimo" },
  { text: "A gratidão é o alicerce de uma vida plena.", author: "Anônimo" },
  { text: "Agradeça pelo hoje, pois o amanhã é um mistério.", author: "Anônimo" },
  { text: "A gratidão é a tinta que colore a vida.", author: "Anônimo" },
  { text: "Ser grato é ter um coração em paz.", author: "Anônimo" },
  { text: "A gratidão é o abraço do universo.", author: "Anônimo" },
  { text: "Agradecer é libertar o coração de fardos inúteis.", author: "Anônimo" },
  { text: "A gratidão é a batida do coração da alma.", author: "Anônimo" },
  { text: "Onde mora a gratidão, a inveja não tem espaço.", author: "Anônimo" },
  { text: "A gratidão é o mel da existência.", author: "Anônimo" },
  { text: "Ser grato é enxergar a luz no fim do túnel.", author: "Anônimo" },
  { text: "A gratidão é o oxigênio da alma.", author: "Anônimo" },
  { text: "Agradecer é sintonizar-se com o bem.", author: "Anônimo" },
  { text: "A gratidão é a joia mais rara de um ser humano.", author: "Anônimo" },
  { text: "O coração grato não conhece a solidão.", author: "Anônimo" },
  { text: "A gratidão é o portal para a sabedoria.", author: "Anônimo" },
  { text: "Agradecer é reconhecer o valor do outro.", author: "Anônimo" },
  { text: "A gratidão é a bússola da felicidade.", author: "Anônimo" },
  { text: "Ser grato é entender que tudo passa e tudo ensina.", author: "Anônimo" },
  { text: "A gratidão é a voz do amor.", author: "Anônimo" },
  { text: "Agradecer é dar um passo em direção à plenitude.", author: "Anônimo" },
  { text: "A gratidão é o tesouro escondido na simplicidade.", author: "Anônimo" },
  { text: "Um coração grato é um coração corajoso.", author: "Anônimo" },
  { text: "A gratidão é o fim da escassez e o início da abundância.", author: "Anônimo" }
];

async function populate() {
  console.log('--- Populando Citações no Firestore ---');

  const quotesCol = collection(db, 'quotes');
  console.log('Collection reference created. Fetching existing quotes...');

  try {
    const snapshot = await getDocs(quotesCol);
    console.log(`Limpando ${snapshot.size} citações antigas...`);
    for (const qDoc of snapshot.docs) {
      await deleteDoc(doc(db, 'quotes', qDoc.id));
    }
  } catch (e) {
    console.error('Erro ao ler/limpar coleção:', e);
    // Continue even if clear fails (maybe no docs yet)
  }

  console.log(`Adicionando ${quotes.length} novas citações...`);
  for (const quote of quotes) {
    try {
      await addDoc(quotesCol, {
        ...quote,
        category: 'gratitude',
        createdAt: new Date().toISOString()
      });
      console.log(`Adicionada: "${quote.text.substring(0, 30)}..."`);
    } catch (e) {
      console.error(`Erro ao adicionar citação: "${quote.text.substring(0, 20)}..."`, e);
      throw e;
    }
  }

  console.log('--- Concluído com sucesso! ---');
  process.exit(0);
}

populate().catch(err => {
  console.error('Erro ao popular citações:', err);
  process.exit(1);
});
