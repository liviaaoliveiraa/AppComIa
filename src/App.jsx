import { useState, useEffect, useRef, useCallback } from 'react';
import { Film, Star, Heart, Music, Play, RotateCcw, Trophy, ShieldAlert, BookOpen } from 'lucide-react';

/* =========================================================================
   CONFIGURAÇÃO DIRETA E REAL DO SUPABASE DO UTILIZADOR
   ========================================================================= */
const SUPABASE_URL = "https://drxvzbmwfbwuettcpgnr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_pDTEpBRWpK7KCzzPn09jtg_MNIGuqIq";

/* =========================================================================
   COMPONENTE AUXILIAR PARA REVELAR ELEMENTOS AO ROLAR O ECRÃ
   ========================================================================= */
function ScrollReveal({ children, delay = 0 }) {
  const [isVisible, setIsVisible] = useState(false);
  const elementRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (elementRef.current) observer.unobserve(elementRef.current);
        }
      },
      { threshold: 0.1 }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      className={`transition-all duration-1000 ease-out transform ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-16'
      }`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export default function App() {
  /* =========================================================================
     ESTADOS DO JOGO "SNOOPY: O ÁS DOS CÉUS"
     ========================================================================= */
  const [gameState, setGameState] = useState('START'); // START, PLAYING, GAMEOVER
  const [score, setScore] = useState(0);
  const [playerName, setPlayerName] = useState('');
  const [submittingScore, setSubmittingScore] = useState(false);
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [supabase, setSupabase] = useState(null);
  const [leaderboard, setLeaderboard] = useState([
    { id: 1, nome: 'Charlie Brown', pontos: 120 },
    { id: 2, nome: 'Lucy', pontos: 90 },
    { id: 3, nome: 'Linus', pontos: 75 }
  ]);

  // Estados internos do Loop de Física do Jogo
  const [snoopyY, setSnoopyY] = useState(150);
  const [obstacles, setObstacles] = useState([]);
  
  const gameAreaRef = useRef(null);
  const requestRef = useRef(null);
  const stateRef = useRef({ snoopyY: 150, velocity: 0, obstacles: [], score: 0, active: false });

  // Lista dos 10 Personagens Clássicos com as suas cores de sombra personalizadas para o Hover e as tuas URLs oficiais!
  const personagens = [
    { 
      id: 1, 
      nome: "Snoopy", 
      bg: "bg-[#E0F2FE]", 
      shadow: "#1E3A8A", 
      img: "https://yt3.googleusercontent.com/eru-eX-tLnngHC4W8fj3T274mcjUPTXk_QBLijhJXuowv6MxibK05n6kiATyEVMJMhErgN5TuiI=s900-c-k-c0x00ffffff-no-rj",
      desc: "O beagle mais famoso e imaginativo do mundo. Adora dormir no telhado da sua casinha vermelha." 
    },
    { 
      id: 2, 
      nome: "Charlie Brown", 
      bg: "bg-[#FEF08A]", 
      shadow: "#EAB308", 
      img: "https://static.wixstatic.com/media/449abe_5bcdc480851443d6b592c87fa3552f4e~mv2.jpg/v1/fill/w_764,h_764,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/cb-color.jpg",
      desc: "O adorável rapaz de camisola amarela que nunca desiste de lançar o seu papagaio de papel." 
    },
    { 
      id: 3, 
      nome: "Woodstock", 
      bg: "bg-[#FEF08A]", 
      shadow: "#FBBF24", 
      img: "https://i.pinimg.com/474x/b7/b8/c6/b7b8c6286d8bad8a2ac8a7af33567fea.jpg",
      desc: "O passarinho amarelo hiperativo que é o melhor amigo e fiel companheiro do Snoopy." 
    },
    { 
      id: 4, 
      nome: "Lucy", 
      bg: "bg-[#FECACA]", 
      shadow: "#EF4444", 
      img: "https://upload.wikimedia.org/wikipedia/en/e/e9/Lucy_van_Pelt.png",
      desc: "A rapariga mandona e cheia de opinião, famosa por dar conselhos na sua barraquinha de psicologia." 
    },
    { 
      id: 5, 
      nome: "Linus", 
      bg: "bg-[#DBEAFE]", 
      shadow: "#3B82F6", 
      img: "https://i.etsystatic.com/10793692/r/il/e8e2d3/6620000893/il_fullxfull.6620000893_214f.jpg",
      desc: "O melhor amigo filósofo do Charlie Brown, que carrega sempre o seu inseparável cobertor azul." 
    },
    { 
      id: 6, 
      nome: "Sally", 
      bg: "bg-[#FCE7F3]", 
      shadow: "#EC4899", 
      img: "https://static.wikia.nocookie.net/peanuts/images/8/88/Sally_Brown.png/revision/latest/scale-to-width/360?cb=20221001140117",
      desc: "A irmã mais nova pragmática do Charlie Brown, apaixonada pelo Linus e louca por respostas fáceis." 
    },
    { 
      id: 7, 
      nome: "Schroeder", 
      bg: "bg-[#DDD6FE]", 
      shadow: "#8B5CF6", 
      img: "https://upload.wikimedia.org/wikipedia/en/b/b7/Schroeder_Piano.png",
      desc: "O virtuoso pianista que passa o dia a tocar no seu pequeno piano de brincar e idolatra Beethoven." 
    },
    { 
      id: 8, 
      nome: "Patty Pimentinha", 
      bg: "bg-[#D1FAE5]", 
      shadow: "#10B981", 
      img: "https://i.pinimg.com/736x/60/3f/cc/603fcc35bc2d344aab4963f9ec90c595.jpg",
      desc: "Líder nata e super desportista. Prefere o desporto aos estudos e chama carinhosamente 'Minduim' ao Charlie." 
    },
    { 
      id: 9, 
      nome: "Marcie", 
      bg: "bg-[#E2E8F0]", 
      shadow: "#64748B", 
      img: "https://upload.wikimedia.org/wikipedia/en/2/24/Marcie_from_Peanuts.png",
      desc: "A melhor amiga genial e de óculos da Patty, a quem ela chama respeitosamente de 'Sir' ou 'Chefe'." 
    },
    { 
      id: 10, 
      nome: "Franklin", 
      bg: "bg-[#FEF3C7]", 
      shadow: "#D97706", 
      img: "https://static.wikia.nocookie.net/peanuts/images/1/13/Franklin-rmbg.png/revision/latest/scale-to-width-down/1200?cb=20251015181945",
      desc: "O amigo calmo e centrado que Charlie Brown conheceu na praia, ótimo ouvinte de conselhos." 
    }
  ];

  // Injeta dinamicamente a biblioteca do Supabase via CDN para evitar erros de importação estática do esbuild
  useEffect(() => {
    const carregarSupabase = async () => {
      try {
        if (!window.supabase) {
          const script = document.createElement('script');
          script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
          script.async = true;
          script.onload = () => {
            if (window.supabase) {
              const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
              setSupabase(client);
              setIsDbConnected(true);
            }
          };
          document.head.appendChild(script);
        } else {
          const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
          setSupabase(client);
          setIsDbConnected(true);
        }
      } catch (e) {
        console.warn("Não foi possível carregar o cliente do Supabase:", e);
      }
    };
    carregarSupabase();
  }, []);

  // Sincroniza referências para evitar atualizações atrasadas no loop de animação
  useEffect(() => {
    stateRef.current.score = score;
    stateRef.current.snoopyY = snoopyY;
    stateRef.current.obstacles = obstacles;
    stateRef.current.active = gameState === 'PLAYING';
  }, [snoopyY, obstacles, score, gameState]);

  /* =========================================================================
     INTEGRAÇÃO COM BANCO DE DADOS (Classificação Real)
     ========================================================================= */
  const buscarLeaderboardReal = useCallback(async () => {
    if (!supabase) return;

    try {
      const { data, error } = await supabase
        .from('ranking') 
        .select('*')
        .order('pontos', { ascending: false })
        .limit(5);
        
      if (error) throw error;
      if (data && data.length > 0) {
        setLeaderboard(data);
      }
    } catch (error) {
      console.error("Erro ao procurar classificação no Supabase:", error.message);
    }
  }, [supabase]);

  /* =========================================================================
     LÓGICA DO LOOP DE JOGO (MOTOR DE FÍSICA)
     ========================================================================= */
  const startGame = () => {
    setScore(0);
    setSnoopyY(150);
    setObstacles([]);
    
    stateRef.current = {
      snoopyY: 150,
      velocity: 0,
      obstacles: [],
      score: 0,
      active: true
    };
    
    setGameState('PLAYING');
  };

  // Faz o Snoopy subir (impulso) ao clicar/tocar/pressionar Espaço
  const handleJump = (e) => {
    if (e) e.preventDefault();
    if (stateRef.current.active) {
      stateRef.current.velocity = -6.5; // Impulso para cima suave e preciso
    }
  };

  // Deteta a tecla Espaço para voar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleJump();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  // Loop Principal do Jogo (Física e Colisões a 60fps)
  useEffect(() => {
    let lastSpawn = 0;
    
    const updateGame = (time) => {
      if (!stateRef.current.active) return;

      const GRAVITY = 0.32; // Gravidade ligeiramente menor para controle preciso
      const height = gameAreaRef.current ? gameAreaRef.current.clientHeight : 400;
      const width = gameAreaRef.current ? gameAreaRef.current.clientWidth : 800;

      // 1. Atualiza a Posição do Snoopy
      let nextVel = stateRef.current.velocity + GRAVITY;
      if (nextVel > 7.5) nextVel = 7.5; // Velocidade máxima de queda moderada
      
      let nextY = stateRef.current.snoopyY + nextVel;
      
      // Limites do teto e do chão
      if (nextY < 0) {
        nextY = 0;
        nextVel = 0;
      }
      if (nextY > height - 45) {
        // Bateu no chão: Fim de Jogo!
        setGameState('GAMEOVER');
        stateRef.current.active = false;
        return;
      }

      stateRef.current.velocity = nextVel;
      setSnoopyY(nextY);

      // 2. Gerador de Obstáculos/Itens (Spawning)
      let currentObstacles = [...stateRef.current.obstacles];
      if (time - lastSpawn > 1300) { // Intervalo maior para dar espaço para respirar
        const rand = Math.random();
        let newObs;

        if (rand < 0.4) {
          // Nuvem de tempestade (Obstáculo lento)
          newObs = {
            id: Date.now(),
            x: width,
            y: Math.random() * (height - 90) + 10,
            type: 'cloud',
            width: 65,
            height: 45,
            collected: false,
            speed: 3.5
          };
        } else if (rand < 0.65) {
          // Avião do Barão Vermelho (Obstáculo rápido)
          newObs = {
            id: Date.now(),
            x: width,
            y: Math.random() * (height - 90) + 10,
            type: 'baron',
            width: 55,
            height: 38,
            collected: false,
            speed: 5.2
          };
        } else if (rand < 0.85) {
          // Woodstock (Moeda comum)
          newObs = {
            id: Date.now(),
            x: width,
            y: Math.random() * (height - 90) + 10,
            type: 'woodstock',
            width: 32,
            height: 32,
            collected: false,
            speed: 4
          };
        } else {
          // Bolachas de Chocolate (Super Moeda)
          newObs = {
            id: Date.now(),
            x: width,
            y: Math.random() * (height - 90) + 10,
            type: 'cookie',
            width: 32,
            height: 32,
            collected: false,
            speed: 4.5
          };
        }

        currentObstacles.push(newObs);
        lastSpawn = time;
      }

      // 3. Move Obstáculos e Verifica Colisões
      const updatedObstacles = currentObstacles
        .map(obs => {
          return { ...obs, x: obs.x - obs.speed };
        })
        .filter(obs => obs.x > -80); // Remove elementos fora do ecrã

      let tempScore = stateRef.current.score;
      let collisionDetected = false;

      const finalObstacles = updatedObstacles.map(obs => {
        if (obs.collected) return obs;

        /* =========================================================================
           FÍSICA DE COLISÃO PRECISA (Margens de Segurança / Hitbox reduzida)
           ========================================================================= */
        const sPaddingX = 12;
        const sPaddingY = 8;
        const snoopyLeft = 40 + sPaddingX;
        const snoopyRight = 95 - sPaddingX;
        const snoopyTop = nextY + sPaddingY;
        const snoopyBottom = nextY + 45 - sPaddingY;

        let obsPaddingX = 6;
        let obsPaddingY = 6;

        if (obs.type === 'cloud') {
          obsPaddingX = 16;
          obsPaddingY = 12;
        } else if (obs.type === 'baron') {
          obsPaddingX = 10;
          obsPaddingY = 8;
        } else if (obs.type === 'woodstock' || obs.type === 'cookie') {
          obsPaddingX = -4; 
          obsPaddingY = -4;
        }

        const obsLeft = obs.x + obsPaddingX;
        const obsRight = obs.x + obs.width - obsPaddingX;
        const obsTop = obs.y + obsPaddingY;
        const obsBottom = obs.y + obs.height - obsPaddingY;

        const hit = (
          snoopyRight > obsLeft &&
          snoopyLeft < obsRight &&
          snoopyBottom > obsTop &&
          snoopyTop < obsBottom
        );

        if (hit) {
          if (obs.type === 'cloud' || obs.type === 'baron') {
            collisionDetected = true;
          } else if (obs.type === 'woodstock') {
            obs.collected = true;
            tempScore += 10;
          } else if (obs.type === 'cookie') {
            obs.collected = true;
            tempScore += 25;
          }
        }
        return obs;
      });

      if (tempScore !== stateRef.current.score) {
        setScore(tempScore);
      }

      if (collisionDetected) {
        setGameState('GAMEOVER');
        stateRef.current.active = false;
        return;
      }

      setObstacles(finalObstacles);
      requestRef.current = requestAnimationFrame(updateGame);
    };

    if (gameState === 'PLAYING') {
      requestRef.current = requestAnimationFrame(updateGame);
    }

    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState]);

  const enviarPontuacao = async (e) => {
    e.preventDefault();
    if (!playerName.trim()) return;

    setSubmittingScore(true);

    if (!supabase) {
      // MODO SIMULAÇÃO (Se as chaves de API não estiverem ativas)
      const novaPontuacao = { id: Date.now(), nome: playerName, pontos: score };
      const listaOrdenada = [...leaderboard, novaPontuacao]
        .sort((a, b) => b.pontos - a.pontos)
        .slice(0, 5);
      setLeaderboard(listaOrdenada);
      playerName('');
      setSubmittingScore(false);
      setGameState('START');
      return;
    }

    // MODO CONECTADO REAL AO SUPABASE
    try {
      const { error } = await supabase
        .from('ranking')
        .insert([{ nome: playerName, pontos: score }]);

      if (error) throw error;
      
      setPlayerName('');
      await buscarLeaderboardReal();
      setGameState('START');
    } catch (error) {
      console.error("Erro ao enviar pontuação para o Supabase:", error.message);
      const novaPontuacao = { id: Date.now(), nome: playerName, pontos: score };
      setLeaderboard([...leaderboard, novaPontuacao].sort((a,b) => b.pontos - a.pontos).slice(0, 5));
      setPlayerName('');
      setGameState('START');
    } finally {
      setSubmittingScore(false);
    }
  };

  return (
    <>
      {/* ESTILOS CSS INJETADOS DIRETAMENTE (Evita erros de importação de arquivo separado) */}
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Comic+Neue:wght@400;700&family=Gochi+Hand&display=swap');
          
          .font-snoopy { font-family: 'Gochi Hand', cursive; }
          .font-body { font-family: 'Comic Neue', cursive; }
          
          /* Sombras no estilo "desenho animado" (Neo-Brutalismo) */
          .comic-shadow { box-shadow: 8px 8px 0px 0px #000000; }
          .comic-shadow-hover { box-shadow: 12px 12px 0px 0px #000000; }
          .comic-shadow-sm { box-shadow: 4px 4px 0px 0px #000000; }
          
          /* Cor Revel Blue */
          .bg-revel-blue { background-color: #1E3A8A; }
          .text-revel-blue { color: #1E3A8A; }
          .border-revel-blue { border-color: #1E3A8A; }

          /* Efeitos de Título em Quadrinho 3D */
          .comic-text-shadow-red {
            text-shadow: 
              3px 3px 0px #000,
              -1px -1px 0px #000,  
              1px -1px 0px #000,
              -1px 1px 0px #000,
              1px 1px 0px #000,
              6px 6px 0px #EF4444;
          }

          .comic-text-shadow-blue {
            text-shadow: 
              3px 3px 0px #000,
              -1px -1px 0px #000,  
              1px -1px 0px #000,
              -1px 1px 0px #000,
              1px 1px 0px #000,
              6px 6px 0px #1E3A8A;
          }

          /* Zigue-zague idêntico à camisa do Charlie Brown */
          .bg-charlie-zigzag {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='80' viewBox='0 0 120 80'%3E%3Cpath d='M0 60 L30 20 L60 60 L90 20 L120 60 L120 35 L90 -5 L60 35 L30 -5 L0 35 Z' fill='%23000000'/%3E%3C/svg%3E");
            background-repeat: repeat-x;
            background-position: center;
          }
        `}
      </style>

      {/* BASE DO SITE */}
      <div className="min-h-screen bg-[#F4F9FF] font-body text-neutral-900 selection:bg-yellow-300 overflow-x-hidden">
        
        {/* HEADER */}
        <header className="bg-white border-b-4 border-black sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-3 group cursor-pointer">
              <div className="bg-yellow-400 p-2 rounded-full border-2 border-black group-hover:rotate-12 transition-transform">
                <Star className="text-black fill-black" size={20} />
              </div>
              <h1 className="text-4xl font-snoopy font-bold tracking-wider text-black group-hover:text-revel-blue transition-colors">
                Peanuts
              </h1>
            </div>
            <nav className="hidden md:flex gap-8 font-bold text-xl text-black">
              <a href="#historia" className="hover:text-revel-blue hover:-translate-y-1 transition-all">Origem</a>
              <a href="#personagens" className="hover:text-revel-blue hover:-translate-y-1 transition-all">Personagens</a>
              <a href="#filmes" className="hover:text-revel-blue hover:-translate-y-1 transition-all">Filmes & Musicais</a>
              <a href="#jogar" className="hover:text-revel-blue hover:-translate-y-1 transition-all">Jogar!</a>
            </nav>
          </div>
        </header>

        {/* HERO SECTION */}
        <section className="bg-yellow-400 pt-20 pb-20 border-b-4 border-black relative overflow-hidden">
          <div className="container mx-auto px-4 text-center relative z-10">
            <ScrollReveal>
              <h2 className="text-8xl md:text-9xl font-snoopy font-bold text-white mb-6 tracking-widest comic-text-shadow-blue transform -rotate-2">
                PEANUTS
              </h2>
            </ScrollReveal>
            
            <p className="text-2xl md:text-3xl text-black font-bold max-w-3xl mx-auto mb-6 bg-white border-4 border-black inline-block px-6 py-2 rounded-2xl comic-shadow-sm">
              Conheça a turma do Snoopy e toda a galera em uma aventura incrível e nostálgica!
            </p>
          </div>

          {/* Faixa de Zigue-Zague */}
          <div className="w-full h-[80px] bg-charlie-zigzag my-12 pointer-events-none transform scale-y-110"></div>
          
          <div className="container mx-auto px-4 text-center relative z-10">
            <a href="#jogar" className="bg-red-500 text-white border-4 border-black px-10 py-5 rounded-3xl font-bold text-2xl inline-flex items-center gap-3 comic-shadow transition-all duration-300 hover:-translate-y-2 hover:comic-shadow-hover hover:bg-revel-blue">
              <Play size={28} className="fill-current" />
              Iniciar Jogo do Snoopy
            </a>
          </div>
        </section>

        {/* SEÇÃO CARD DE INTRODUÇÃO HISTÓRICA */}
        <section id="historia" className="py-20 container mx-auto px-4">
          <ScrollReveal>
            <div className="max-w-5xl mx-auto bg-white border-4 border-black rounded-3xl p-8 md:p-12 comic-shadow hover:[box-shadow:12px_12px_0px_0px_#1E3A8A] transition-all duration-300 flex flex-col md:flex-row items-center gap-10">
              <div className="md:w-1/3 flex justify-center">
                {/* Selo Clássico estilo Retrô */}
                <div className="bg-yellow-400 p-8 rounded-3xl border-4 border-black comic-shadow-sm rotate-3 hover:rotate-0 transition-transform cursor-pointer">
                  <span className="text-6xl text-black block text-center drop-shadow-md font-snoopy">1950</span>
                  <span className="font-bold text-center block text-neutral-800 mt-3 text-lg leading-snug">Charles Schulz cria uma lenda!</span>
                </div>
              </div>
              <div className="md:w-2/3">
                <div className="flex items-center gap-3 mb-4">
                  <BookOpen className="text-revel-blue" size={32} />
                  <h3 className="text-4xl md:text-5xl font-snoopy font-bold text-black">A Origem de Peanuts</h3>
                </div>
                <p className="text-xl md:text-2xl font-bold text-neutral-800 leading-relaxed mb-6">
                  A tirinha icónica estreou oficialmente em <span className="text-revel-blue font-extrabold">2 de outubro de 1950</span>, escrita e desenhada do início ao fim pelo brilhante artista norte-americano <span className="bg-yellow-200 px-2 py-0.5 rounded border border-black text-black">Charles M. Schulz</span>.
                </p>
                <p className="text-lg text-neutral-600 font-bold leading-relaxed">
                  O que começou de forma tímida em apenas 7 jornais tornou-se num dos maiores fenómenos culturais da história mundial! Com mais de 17.000 tirinhas publicadas em 75 países, Peanuts apresentou ao mundo a genialidade inocente do cãozinho Snoopy, a persistência de Charlie Brown e a beleza das amizades de infância de forma única, fofa e cativante.
                </p>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* JOGO SECTION - SNOOPY: O ÁS DOS CÉUS */}
        <section id="jogar" className="py-24 container mx-auto px-4">
          <ScrollReveal>
            <div className="text-center mb-16">
              <h3 className="text-6xl md:text-7xl font-snoopy font-bold text-white comic-text-shadow-blue bg-white border-4 border-black px-10 py-3 rounded-2xl inline-block transform rotate-1">
                Snoopy: Ás dos Céus
              </h3>
              <p className="text-2xl font-bold text-neutral-800 bg-yellow-300 border-4 border-black inline-block px-6 py-2 rounded-xl mt-6 transform -rotate-1">
                Sobe para o telhado da casinha e desvia-te dos aviões inimigos!
              </p>
            </div>
          </ScrollReveal>

          <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-12 items-stretch">
            
            {/* Tela do Jogo */}
            <div className="lg:w-2/3 flex flex-col">
              <div className="bg-black border-8 border-black rounded-3xl overflow-hidden relative flex-grow min-h-[400px] comic-shadow select-none" ref={gameAreaRef}>
                
                {/* Céu de Fundo */}
                <div className="absolute inset-0 bg-gradient-to-b from-sky-400 to-sky-200 overflow-hidden">
                  
                  {/* Linha do Zigue-zague estilizada no céu */}
                  <div className="absolute inset-0 opacity-10 bg-charlie-zigzag bg-repeat-x scale-y-50"></div>
                  
                  {/* GAME STATE: START */}
                  {gameState === 'START' && (
                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-center p-6 z-30">
                      <h4 className="text-white text-5xl font-snoopy mb-2 tracking-wide text-yellow-300">Pronto para Voar?</h4>
                      <p className="text-white font-bold text-lg max-w-md mb-6">
                        Pressiona <span className="bg-yellow-400 text-black px-2 py-0.5 rounded border border-black">Espaço</span>, clica ou toca no ecrã para voar para cima. Desvia-te dos perigos e apanha os Woodstocks!
                      </p>
                      <button 
                        onClick={startGame}
                        className="bg-red-500 text-white border-4 border-black px-8 py-3 rounded-2xl font-bold text-2xl comic-shadow-sm hover:bg-yellow-400 hover:text-black hover:scale-105 transition-all flex items-center gap-2"
                      >
                        <Play size={24} className="fill-current" /> Começar Missão!
                      </button>
                    </div>
                  )}

                  {/* GAME STATE: GAMEOVER */}
                  {gameState === 'GAMEOVER' && (
                    <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center text-center p-6 z-30">
                      <div className="bg-red-600 p-2 rounded-full border-4 border-black text-white animate-bounce mb-3">
                        <ShieldAlert size={36} />
                      </div>
                      <h4 className="text-white text-5xl font-snoopy mb-2 text-red-500 drop-shadow-md">Que Puxa! Fim de Jogo</h4>
                      <p className="text-yellow-300 font-bold text-3xl mb-6">Pontuação Final: {score} pts</p>

                      <div className="flex flex-col sm:flex-row gap-4 w-full justify-center max-w-md">
                        {/* Formulário para guardar no Banco de Dados */}
                        <form onSubmit={enviarPontuacao} className="bg-white p-4 rounded-2xl border-4 border-black flex flex-col gap-2 flex-grow">
                          <label className="text-sm font-bold text-black text-left">Grava o teu recorde no Placar:</label>
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              value={playerName}
                              onChange={(e) => setPlayerName(e.target.value)}
                              placeholder="Teu nome"
                              className="border-2 border-black rounded-lg px-2 py-1 text-black text-sm font-bold focus:outline-none flex-grow bg-blue-50"
                              required
                            />
                            <button 
                              type="submit" 
                              disabled={submittingScore}
                              className="bg-revel-blue text-white font-bold text-xs px-3 py-1 rounded-lg border-2 border-black hover:bg-yellow-400 hover:text-black transition-colors"
                            >
                              {submittingScore ? '...' : 'Guardar'}
                            </button>
                          </div>
                        </form>

                        <button 
                          onClick={startGame}
                          className="bg-yellow-400 text-black border-4 border-black px-6 py-4 rounded-2xl font-bold text-xl hover:bg-red-500 hover:text-white transition-colors flex items-center justify-center gap-2"
                        >
                          <RotateCcw size={20} /> Tentar de Novo
                        </button>
                      </div>
                    </div>
                  )}

                  {/* HUD: Placar Atual */}
                  {gameState === 'PLAYING' && (
                    <div className="absolute top-4 left-4 bg-white border-2 border-black px-4 py-1.5 rounded-xl font-bold text-xl comic-shadow-sm z-20 flex items-center gap-2">
                      <Star size={18} className="fill-yellow-400 text-black" />
                      Pontos: {score}
                    </div>
                  )}

                  {/* Elemento Interativo: Snoopy */}
                  <div 
                    onClick={handleJump}
                    onTouchStart={handleJump}
                    className="absolute left-10 transition-transform duration-75 cursor-pointer z-10"
                    style={{ 
                      top: `${snoopyY}px`,
                      width: '55px', 
                      height: '45px'
                    }}
                  >
                    <svg viewBox="0 0 100 80" className="w-full h-full drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">
                      <rect x="25" y="40" width="50" height="35" fill="#EF4444" stroke="#000" strokeWidth="3" />
                      <rect x="40" y="55" width="20" height="20" rx="5" fill="#000" />
                      <polygon points="15,40 50,15 85,40" fill="#EF4444" stroke="#000" strokeWidth="3" />
                      <line x1="82" y1="40" x2="82" y2="20" stroke="#000" strokeWidth="4" />
                      <line x1="82" y1="40" x2="82" y2="60" stroke="#000" strokeWidth="4" />
                      <circle cx="82" cy="40" r="4" fill="#FEF08A" stroke="#000" strokeWidth="2" />
                      <ellipse cx="48" cy="22" rx="16" ry="7" fill="#FFF" stroke="#000" strokeWidth="3" />
                      <circle cx="58" cy="20" r="7" fill="#FFF" stroke="#000" strokeWidth="3" />
                      <path d="M 46 22 C 46 28, 41 28, 41 22 Z" fill="#000" />
                      <circle cx="64" cy="18" r="2" fill="#000" />
                      <path d="M 51 24 L 38 29 L 38 33 Z" fill="#EF4444" stroke="#000" strokeWidth="2" />
                    </svg>
                  </div>

                  {/* Obstáculos */}
                  {obstacles.map(obs => {
                    if (obs.collected) return null;

                    return (
                      <div
                        key={obs.id}
                        className="absolute transition-all duration-75"
                        style={{
                          left: `${obs.x}px`,
                          top: `${obs.y}px`,
                          width: `${obs.width}px`,
                          height: `${obs.height}px`
                        }}
                      >
                        {obs.type === 'cloud' && (
                          <svg viewBox="0 0 100 60" className="w-full h-full drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">
                            <path d="M10 40 Q25 15 45 30 Q65 10 85 35 Q95 45 80 50 Q50 55 15 50 Z" fill="#94A3B8" stroke="#000" strokeWidth="3" />
                            <path d="M 25 42 L 35 48" stroke="#FBBF24" strokeWidth="3" />
                            <path d="M 50 38 L 60 46" stroke="#FBBF24" strokeWidth="3" />
                          </svg>
                        )}

                        {obs.type === 'baron' && (
                          <svg viewBox="0 0 100 60" className="w-full h-full drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">
                            <rect x="20" y="25" width="60" height="15" rx="5" fill="#EF4444" stroke="#000" strokeWidth="3" />
                            <rect x="45" y="10" width="10" height="40" rx="3" fill="#000" stroke="#000" strokeWidth="2" />
                            <polygon points="15,20 30,32 15,45" fill="#EF4444" stroke="#000" strokeWidth="3" />
                            <circle cx="50" cy="32" r="5" fill="#FFF" stroke="#000" strokeWidth="2" />
                          </svg>
                        )}

                        {obs.type === 'woodstock' && (
                          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[2px_2px_0px_rgba(0,0,0,1)] animate-bounce">
                            <circle cx="50" cy="50" r="30" fill="#FBBF24" stroke="#000" strokeWidth="4" />
                            <path d="M45,20 L30,5 L38,20 L25,12 L35,25 Z" fill="#FBBF24" stroke="#000" strokeWidth="2" />
                            <circle cx="60" cy="45" r="3" fill="#000" />
                            <polygon points="75,45 90,52 75,60" fill="#FBBF24" stroke="#000" strokeWidth="3" />
                          </svg>
                        )}

                        {obs.type === 'cookie' && (
                          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[2px_2px_0px_rgba(0,0,0,1)] animate-pulse">
                            <circle cx="50" cy="50" r="35" fill="#D97706" stroke="#000" strokeWidth="5" />
                            <circle cx="40" cy="40" r="5" fill="#451A03" />
                            <circle cx="60" cy="42" r="6" fill="#451A03" />
                            <circle cx="50" cy="65" r="5" fill="#451A03" />
                            <circle cx="35" cy="58" r="4" fill="#451A03" />
                          </svg>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div 
                  className="absolute inset-0 z-0 cursor-pointer"
                  onClick={handleJump}
                  onTouchStart={handleJump}
                />
              </div>
            </div>

            {/* Placar de Líderes */}
            <div className="lg:w-1/3 bg-white p-8 rounded-3xl border-4 border-black comic-shadow flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <Trophy className="text-yellow-400 fill-yellow-400" size={32} />
                  <h4 className="font-snoopy font-bold text-4xl text-black">Recordistas</h4>
                </div>
                
                <p className="text-md font-bold text-neutral-600 mb-6 leading-relaxed">
                  Mostra a tua habilidade de voo! O ranking lê e escreve os dados diretamente no Supabase em tempo real!
                </p>

                <div className="space-y-4">
                  {leaderboard.map((player, index) => (
                    <div 
                      key={player.id || index} 
                      className={`flex items-center justify-between p-4 rounded-2xl border-4 border-black font-bold transition-transform hover:-translate-y-1 ${
                        index === 0 ? 'bg-yellow-100 border-yellow-400 shadow-sm' : 'bg-blue-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-snoopy text-neutral-500">#{index + 1}</span>
                        <span className="text-lg text-black">{player.nome}</span>
                      </div>
                      <span className="text-xl text-revel-blue">{player.pontos} pts</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 pt-4 border-t-2 border-black border-dashed flex flex-col gap-1">
                <span className="text-xs font-bold text-neutral-400">
                  Banco de Dados: {isDbConnected ? '🟢 Supabase Ligado' : '🟡 Modo Simulação (Sem Chaves)'}
                </span>
                {!isDbConnected && (
                  <span className="text-[10px] text-neutral-400 leading-tight">
                    Insere as chaves na Vercel para ligar o Placar Real!
                  </span>
                )}
              </div>
            </div>

          </div>
        </section>

        {/* PERSONAGENS SECTION */}
        <section id="personagens" className="py-24 container mx-auto px-4">
          <ScrollReveal>
            <div className="flex flex-col items-center gap-3 mb-16 text-center">
              <Heart className="text-red-500 fill-red-500 animate-pulse" size={50} />
              <h3 className="text-6xl md:text-7xl font-snoopy font-bold text-white comic-text-shadow-red bg-yellow-400 border-4 border-black px-8 py-3 rounded-2xl transform rotate-1 inline-block">
                A Turma do Snoopy
              </h3>
            </div>
          </ScrollReveal>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {personagens.map((p) => (
              <ScrollReveal key={p.id} delay={p.id * 50}>
                <div 
                  className="bg-white rounded-3xl border-4 border-black comic-shadow overflow-hidden transition-all duration-300 hover:-translate-y-4 hover:-translate-x-1 cursor-pointer h-full flex flex-col"
                  style={{ '--hover-shadow-color': p.shadow }}
                  onMouseEnter={(e) => e.currentTarget.style.boxShadow = `12px 12px 0px 0px ${p.shadow}`}
                  onMouseLeave={(e) => e.currentTarget.style.boxShadow = '8px 8px 0px 0px #000000'}
                >
                  <div className={`h-56 border-b-4 border-black ${p.bg} flex justify-center items-center overflow-hidden`}>
                    <img 
                      src={p.img} 
                      alt={p.nome} 
                      className="w-full h-full object-contain p-4 transition-transform duration-300 hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = `https://placehold.co/400x300/E0F2FE/000000?text=${p.nome.replace(" ", "+")}`;
                      }}
                    />
                  </div>
                  <div className="p-6 flex-grow flex flex-col justify-between">
                    <div>
                      <h4 className="text-4xl font-snoopy font-bold text-black mb-2 transition-colors">{p.nome}</h4>
                      <p className="text-neutral-700 font-bold text-lg leading-snug">{p.desc}</p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* FILMES E MUSICAIS SECTION - Fundo Azul Revel */}
        <section id="filmes" className="py-24 bg-revel-blue border-y-4 border-black text-white">
          <div className="container mx-auto px-4">
            <ScrollReveal>
              <div className="flex flex-col items-center gap-3 mb-16 text-center">
                <Film className="text-yellow-400 fill-yellow-400 animate-bounce" size={50} />
                <h3 className="text-6xl md:text-7xl font-snoopy font-bold text-black bg-white border-4 border-black px-10 py-3 rounded-2xl transform -rotate-1 inline-block comic-shadow-sm">
                  Filmes & Musicais
                </h3>
              </div>
            </ScrollReveal>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl mx-auto">
              
              {/* Filme 1: Peanuts O Filme */}
              <ScrollReveal delay={100}>
                <div className="bg-white rounded-3xl border-4 border-black overflow-hidden flex flex-col sm:flex-row h-full comic-shadow transition-all duration-500 hover:-translate-y-3 hover:comic-shadow-hover hover:bg-yellow-400 group cursor-pointer text-black">
                  <div className="sm:w-2/5 border-b-4 sm:border-b-0 sm:border-r-4 border-black bg-blue-100 flex items-center justify-center">
                     <img 
                      src="https://m.media-amazon.com/images/I/81-jSTE9ZJL._AC_UF894,1000_QL80_.jpg" 
                      alt="Snoopy e Charlie Brown: Peanuts, O Filme" 
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "https://placehold.co/300x400/EBF8FF/000000?text=Peanuts:+O+Filme";
                      }}
                    />
                  </div>
                  <div className="sm:w-3/5 p-8 flex flex-col justify-between">
                    <div>
                      <span className="bg-red-500 text-white font-bold text-xs px-3 py-1 rounded-full border-2 border-black">Animação 3D</span>
                      <h4 className="text-3xl font-snoopy font-bold mt-2 text-revel-blue group-hover:text-black transition-colors">Snoopy & Charlie Brown (2015)</h4>
                      <p className="text-neutral-700 font-bold text-md mt-4 leading-relaxed group-hover:text-black">
                        Charlie Brown tenta impressionar a Garotinha Ruiva, enquanto Snoopy comanda aviões nos céus para enfrentar o temível Barão Vermelho.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-6">
                      <Star className="text-yellow-400 fill-yellow-400" size={18} />
                      <span className="font-bold">Nota da Crítica: ⭐⭐⭐⭐⭐</span>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              {/* Filme 2: A Charlie Brown Christmas */}
              <ScrollReveal delay={200}>
                <div className="bg-white rounded-3xl border-4 border-black overflow-hidden flex flex-col sm:flex-row h-full comic-shadow transition-all duration-500 hover:-translate-y-3 hover:comic-shadow-hover hover:bg-yellow-400 group cursor-pointer text-black">
                  <div className="sm:w-2/5 border-b-4 sm:border-b-0 sm:border-r-4 border-black bg-green-100 flex items-center justify-center">
                     <img 
                      src="https://m.media-amazon.com/images/M/MV5BMjViMWMxNWItYTk2OC00MWQwLWIyMzktNDQ4YWIyYjcxZGIyXkEyXkFqcGc@._V1_FMjpg_UX1000_.jpg" 
                      alt="O Natal de Charlie Brown" 
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "https://placehold.co/300x400/F0FDF4/000000?text=Especial+Natal";
                      }}
                    />
                  </div>
                  <div className="sm:w-3/5 p-8 flex flex-col justify-between">
                    <div>
                      <span className="bg-green-600 text-white font-bold text-xs px-3 py-1 rounded-full border-2 border-black">Especial de TV</span>
                      <h4 className="text-3xl font-snoopy font-bold mt-2 text-revel-blue group-hover:text-black transition-colors">O Natal de Charlie Brown (1965)</h4>
                      <p className="text-neutral-700 font-bold text-md mt-4 leading-relaxed group-hover:text-black">
                        Charlie Brown procura o verdadeiro significado do Natal enquanto adota uma pequena e frágil árvore de natal rejeitada por todos.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-6">
                      <Star className="text-yellow-400 fill-yellow-400" size={18} />
                      <span className="font-bold">Um clássico eterno da TV mundial!</span>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              {/* Filme 3: Great Pumpkin */}
              <ScrollReveal delay={300}>
                <div className="bg-white rounded-3xl border-4 border-black overflow-hidden flex flex-col sm:flex-row h-full comic-shadow transition-all duration-500 hover:-translate-y-3 hover:comic-shadow-hover hover:bg-yellow-400 group cursor-pointer text-black">
                  <div className="sm:w-2/5 border-b-4 sm:border-b-0 sm:border-r-4 border-black bg-orange-100 flex items-center justify-center">
                     <img 
                      src="https://www.aabbportoalegre.com.br/intranet/modulos/biblioteca/imgs/2530.jpg" 
                      alt="É a Grande Abóbora, Charlie Brown" 
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "https://placehold.co/300x400/FFF7ED/000000?text=Grande+Abobora";
                      }}
                    />
                  </div>
                  <div className="sm:w-3/5 p-8 flex flex-col justify-between">
                    <div>
                      <span className="bg-orange-500 text-white font-bold text-xs px-3 py-1 rounded-full border-2 border-black">Halloween</span>
                      <h4 className="text-3xl font-snoopy font-bold mt-2 text-revel-blue group-hover:text-black transition-colors">A Grande Abóbora (1966)</h4>
                      <p className="text-neutral-700 font-bold text-md mt-4 leading-relaxed group-hover:text-black">
                        Linus passa a noite de Halloween esperando pela Grande Abóbora numa plantação, enquanto os outros se divertem nas travessuras.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-6">
                      <Star className="text-yellow-400 fill-yellow-400" size={18} />
                      <span className="font-bold">Divertido e absurdamente fofo.</span>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              {/* Musical 4: You're a Good Man, Charlie Brown */}
              <ScrollReveal delay={400}>
                <div className="bg-white rounded-3xl border-4 border-black overflow-hidden flex flex-col sm:flex-row h-full comic-shadow transition-all duration-500 hover:-translate-y-3 hover:comic-shadow-hover hover:bg-yellow-400 group cursor-pointer text-black">
                  <div className="sm:w-2/5 border-b-4 sm:border-b-0 sm:border-r-4 border-black bg-purple-100 flex items-center justify-center">
                     <img 
                      src="https://m.media-amazon.com/images/M/MV5BNDcxNWUxOWQtNzU3MC00YmI5LThkNGEtODRkNWIyMTI1Y2Y0XkEyXkFqcGc@._V1_.jpg" 
                      alt="Você é um Bom Homem, Charlie Brown" 
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "https://placehold.co/300x400/FAF5FF/000000?text=Musical+Broadway";
                      }}
                    />
                  </div>
                  <div className="sm:w-3/5 p-8 flex flex-col justify-between">
                    <div>
                      <div className="flex gap-2">
                        <span className="bg-purple-600 text-white font-bold text-xs px-3 py-1 rounded-full border-2 border-black flex items-center gap-1">
                          <Music size={10} /> Broadway
                        </span>
                      </div>
                      <h4 className="text-3xl font-snoopy font-bold mt-2 text-revel-blue group-hover:text-black transition-colors">Você é um Bom Homem (Musical)</h4>
                      <p className="text-neutral-700 font-bold text-md mt-4 leading-relaxed group-hover:text-black">
                        Uma aclamada adaptação musical com canções inesquecíveis que mostram um dia na vida agitada e reflexiva de Charlie Brown e sua turma.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-6">
                      <Star className="text-yellow-400 fill-yellow-400" size={18} />
                      <span className="font-bold">Vencedor de diversos prémios Tony!</span>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="bg-black text-white py-16 text-center border-t-8 border-yellow-400">
          <div className="container mx-auto px-4">
            <h2 className="font-snoopy text-5xl mb-4 text-yellow-400 tracking-wider">Peanuts Universe</h2>
            <p className="font-bold text-xl mb-2 text-neutral-300">Projeto para o Desafio Extra - Front End 1</p>
            <p className="text-neutral-500 font-bold text-lg">Construído de forma ultra criativa e elegante com React, Tailwind CSS e Supabase.</p>
          </div>
        </footer>

      </div>
    </>
  );
}