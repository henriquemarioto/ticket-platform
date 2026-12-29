import { EventCategory, SectorType } from '@prisma/client';
import { getBrasiliaDateKey, startOfBrasiliaDay } from '../utils/date-formatters';

const HOUR = 60 * 60 * 1000;

interface DemoSector {
  name: string;
  type: SectorType;
  price: number;
  capacity: number;
  rows?: string[];
  seatsPerRow?: number;
}

export interface DemoEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  bannerUrl: string;
  locationName: string;
  street: string;
  number: string;
  neighborhood: string;
  city: string;
  eventDate: Date;
  endDate: Date;
  entryStartTime: Date;
  isAdult: boolean;
  sectors: DemoSector[];
}

export function buildDemoEvents(now: Date): DemoEvent[] {
  // Para eventos futuros dinâmicos a partir de hoje, no relógio de Brasília
  const getFutureDate = (daysAhead: number, hours = 20, minutes = 0, durationHours = 3, gateOpeningHours = 1) => {
    const midnight = startOfBrasiliaDay(getBrasiliaDateKey(now.getTime() + daysAhead * 24 * HOUR));
    const eventDate = new Date(midnight.getTime() + hours * HOUR + minutes * 60 * 1000);
    const endDate = new Date(eventDate.getTime() + durationHours * HOUR);
    const entryStartTime = new Date(eventDate.getTime() - gateOpeningHours * HOUR);

    return { eventDate, endDate, entryStartTime };
  };

  // Portões já abertos e início no 4º dia: vendáveis e validáveis durante todo o ciclo de 3 dias, em qualquer hora da renovação
  const getOpenGatesEvent = (hours: number, minutes: number, durationHours: number) => ({
    ...getFutureDate(4, hours, minutes, durationHours),
    entryStartTime: new Date((Math.floor(now.getTime() / HOUR) - 2) * HOUR),
  });

  return [
    // ==========================================
    // --- EVENTOS COM PORTÕES JÁ ABERTOS ---
    // ==========================================
    {
      id: 'demo-festival-indie-rock',
      title: 'Festival Indie Rock 2026',
      description:
        'Prepare-se para uma noite lendária com as bandas mais aclamadas do cenário indie rock nacional e internacional reunidas em um único palco. O Espaço Unimed contará com uma infraestrutura acústica de última geração, iluminação imersiva, praça de alimentação gourmet com food trucks selecionados e lounges exclusivos para proporcionar uma experiência inesquecível a todos os fãs de boa música.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1600&q=80',
      locationName: 'Espaço Unimed',
      street: 'Rua Tagipuru',
      number: '795',
      neighborhood: 'Barra Funda',
      city: 'São Paulo, SP',
      ...getOpenGatesEvent(16, 0, 4), // Em 4 dias, às 16h
      isAdult: false,
      sectors: [
        { name: 'Pista Geral', type: SectorType.GENERAL_ADMISSION, price: 120.0, capacity: 300 },
        { name: 'Pista Premium Front Stage', type: SectorType.GENERAL_ADMISSION, price: 220.0, capacity: 100 },
        {
          name: 'Plateia VIP Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 250.0,
          capacity: 30,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 10,
        },
      ],
    },
    {
      id: 'demo-festival-gastronomico',
      title: 'Festival Gastronômico & Cervejeiro',
      description:
        'O maior encontro de sabores, cultura e cervejas artesanais de São Paulo chega à grandiosa esplanada do Memorial da América Latina. O evento conta com mais de quarenta operações gastronômicas premiadas, trinta mestres cervejeiros locais, três palcos simultâneos com música ao vivo, workshops culinários interativos e espaço exclusivo para toda a família desfrutar de momentos memoráveis.',
      category: EventCategory.FESTIVAL,
      bannerUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1600&q=80',
      locationName: 'Memorial da América Latina',
      street: 'Avenida Mário de Andrade',
      number: '664',
      neighborhood: 'Barra Funda',
      city: 'São Paulo, SP',
      ...getOpenGatesEvent(14, 0, 6), // Em 4 dias, às 14h
      isAdult: false,
      sectors: [
        { name: 'Passe Diário Geral', type: SectorType.GENERAL_ADMISSION, price: 50.0, capacity: 500 },
        { name: 'Passaporte Weekend (2 Dias)', type: SectorType.GENERAL_ADMISSION, price: 85.0, capacity: 250 },
        { name: 'Experiência VIP Degustação', type: SectorType.GENERAL_ADMISSION, price: 180.0, capacity: 80 },
      ],
    },
    {
      id: 'demo-fantasma-da-opera',
      title: 'O Fantasma da Ópera: O Musical',
      description:
        'A obra-prima definitiva de Andrew Lloyd Webber ganha vida no palco do grandioso Teatro Renault em uma superprodução com elenco estelar e orquestra sinfônica ao vivo. Figurinos deslumbrantes originais da Broadway, cenários suntuosos e efeitos cênicos de tirar o fôlego recriam a clássica e comovente história de amor nos subterrâneos da Ópera de Paris com máxima fidelidade e emoção.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1580809361436-42a7ec204889?w=1600&q=80',
      locationName: 'Teatro Renault',
      street: 'Avenida Brigadeiro Luís Antônio',
      number: '411',
      neighborhood: 'Bela Vista',
      city: 'São Paulo, SP',
      ...getOpenGatesEvent(20, 0, 3.5), // Em 4 dias, às 20h
      isAdult: false,
      sectors: [
        {
          name: 'Plateia VIP Central',
          type: SectorType.NUMBERED_SEATS,
          price: 320.0,
          capacity: 30,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 10,
        },
        {
          name: 'Plateia Lateral',
          type: SectorType.NUMBERED_SEATS,
          price: 220.0,
          capacity: 16,
          rows: ['A', 'B'],
          seatsPerRow: 8,
        },
        {
          name: 'Balcão Superior',
          type: SectorType.NUMBERED_SEATS,
          price: 120.0,
          capacity: 20,
          rows: ['A', 'B'],
          seatsPerRow: 10,
        },
      ],
    },
    {
      id: 'demo-interestelar-imax',
      title: 'Interestelar: Edição Especial IMAX 70mm',
      description:
        'A obra-prima cinematográfica de Christopher Nolan retorna com toda a sua magnitude na gigantesca tela do UCI IMAX do Bourbon Shopping Pompeia. Vivencie a épica jornada interestelar através de um buraco de minhoca com imagem cristalina em alta definição e som imersivo de 12 canais com a inconfundível trilha sonora de Hans Zimmer, oferecendo uma experiência imersiva sem igual.',
      category: EventCategory.MOVIE,
      bannerUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1600&q=80',
      locationName: 'UCI IMAX Bourbon Shopping',
      street: 'Rua Palestra Itália',
      number: '500',
      neighborhood: 'Perdizes',
      city: 'São Paulo, SP',
      ...getOpenGatesEvent(19, 30, 3.5), // Em 4 dias, às 19h30
      isAdult: false,
      sectors: [
        {
          name: 'Poltronas VIP IMAX',
          type: SectorType.NUMBERED_SEATS,
          price: 72.0,
          capacity: 24,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 8,
        },
        {
          name: 'Poltronas Centrais',
          type: SectorType.NUMBERED_SEATS,
          price: 54.0,
          capacity: 16,
          rows: ['A', 'B'],
          seatsPerRow: 8,
        },
      ],
    },

    // ==========================================
    // --- EVENTOS FUTUROS (PRÓXIMOS DIAS E SEMANAS) ---
    // ==========================================
    {
      id: 'demo-coldplay-tribute',
      title: 'Coldplay Tribute: A Sky Full of Stars Tour',
      description:
        'A maior e mais espetacular homenagem ao Coldplay de toda a América Latina desembarca no Allianz Parque para uma apresentação monumental. O espetáculo traz uma réplica fiel dos shows de estádio da banda britânica, com pulseiras de LED sincronizadas distribuídas ao público, show pirotécnico inesquecível, lasers multicoloridos e um repertório com todos os grandes sucessos da carreira.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1600&q=80',
      locationName: 'Allianz Parque',
      street: 'Avenida Francisco Matarazzo',
      number: '1705',
      neighborhood: 'Água Branca',
      city: 'São Paulo, SP',
      ...getFutureDate(1, 21, 0, 3.5, 2), // Amanhã
      isAdult: false,
      sectors: [
        { name: 'Pista Comum', type: SectorType.GENERAL_ADMISSION, price: 160.0, capacity: 500 },
        { name: 'Pista Premium', type: SectorType.GENERAL_ADMISSION, price: 320.0, capacity: 150 },
        {
          name: 'Cadeira Inferior Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 280.0,
          capacity: 32,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 8,
        },
      ],
    },
    {
      id: 'demo-auto-da-compadecida',
      title: 'O Auto da Compadecida: A Peça Clássica',
      description:
        'A consagrada obra-prima de Ariano Suassuna ganha nova e emocionante montagem no palco principal do Grande Teatro do Palácio das Artes em Belo Horizonte. As hilariantes peripécias de João Grilo e Chicó no sertão paraibano ganham vida com elenco estelar, banda regional executando trilha sonora ao vivo e uma cenografia primorosa que homenageia a rica cultura e poesia popular nordestina.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1503095396549-807759245b35?w=1600&q=80',
      locationName: 'Grande Teatro do Palácio das Artes',
      street: 'Avenida Afonso Pena',
      number: '1537',
      neighborhood: 'Centro',
      city: 'Belo Horizonte, MG',
      ...getFutureDate(2, 19, 0, 2.5, 1), // Em 2 dias
      isAdult: false,
      sectors: [
        {
          name: 'Plateia Baixa Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 110.0,
          capacity: 24,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 8,
        },
        {
          name: 'Plateia Alta Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 80.0,
          capacity: 16,
          rows: ['A', 'B'],
          seatsPerRow: 8,
        },
      ],
    },
    {
      id: 'demo-orquestra-classicos-do-rock',
      title: 'Orquestra Sinfônica & Clássicos do Rock',
      description:
        'Uma fusão arrebatadora entre a sofisticação da música erudita e a energia visceral do rock and roll no imponente Theatro Municipal do Rio de Janeiro. Sob a regência de maestros renomados, mais de 60 músicos de orquestra executam arranjos sinfônicos inéditos para lendas como Queen, Pink Floyd, Led Zeppelin, Metallica e Deep Purple, criando uma atmosfera acústica emocionante e grandiosa.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=1600&q=80',
      locationName: 'Theatro Municipal do Rio de Janeiro',
      street: 'Praça Floriano',
      number: 'S/N',
      neighborhood: 'Centro',
      city: 'Rio de Janeiro, RJ',
      ...getFutureDate(3, 19, 30, 3, 1), // Em 3 dias
      isAdult: false,
      sectors: [
        {
          name: 'Plateia Nobre Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 190.0,
          capacity: 24,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 8,
        },
        {
          name: 'Balcão Nobre Numerado',
          type: SectorType.NUMBERED_SEATS,
          price: 140.0,
          capacity: 20,
          rows: ['A', 'B'],
          seatsPerRow: 10,
        },
        { name: 'Galeria Superior', type: SectorType.GENERAL_ADMISSION, price: 80.0, capacity: 150 },
      ],
    },
    {
      id: 'demo-aurora-music-festival',
      title: 'Aurora Winter Lights & Music Festival',
      description:
        'Uma experiência multissensorial deslumbrante que transforma a arquitetura icônica da Ópera de Arame em uma instalação viva de arte e som. O festival une esculturas lumínicas futuristas, projeções holográficas sobre as águas do lago e apresentações ao vivo de indie folk, ambient e synth-pop, criando uma atmosfera mágica e imersiva sem precedentes na cena cultural de Curitiba.',
      category: EventCategory.FESTIVAL,
      bannerUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1600&q=80',
      locationName: 'Ópera de Arame',
      street: 'Rua João Gava',
      number: '920',
      neighborhood: 'Abranches',
      city: 'Curitiba, PR',
      ...getFutureDate(4, 18, 0, 8, 1), // Em 4 dias
      isAdult: false,
      sectors: [
        { name: 'Entrada Geral Parque + Palco', type: SectorType.GENERAL_ADMISSION, price: 110.0, capacity: 350 },
        {
          name: 'Camarote Panorâmico Numerado',
          type: SectorType.NUMBERED_SEATS,
          price: 220.0,
          capacity: 16,
          rows: ['A', 'B'],
          seatsPerRow: 8,
        },
      ],
    },
    {
      id: 'demo-stand-up-comedy-night',
      title: 'Stand-up Comedy Night: Risos Sem Limites',
      description:
        'Uma noite inesquecível de gargalhadas garantidas no tradicional palco do Teatro Gazeta, no coração da Avenida Paulista. Quatro dos maiores comediantes da atualidade apresentam textos 100% inéditos, piadas ácidas, improvisos hilários e observações cotidianas afiadas em um espetáculo descontraído e dinâmico, recomendado para maiores de 18 anos que buscam diversão de alto nível.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=1600&q=80',
      locationName: 'Teatro Gazeta',
      street: 'Avenida Paulista',
      number: '900',
      neighborhood: 'Bela Vista',
      city: 'São Paulo, SP',
      ...getFutureDate(5, 20, 30, 2.5, 1), // Em 5 dias
      isAdult: true,
      sectors: [
        {
          name: 'Setor Ouro Numerado',
          type: SectorType.NUMBERED_SEATS,
          price: 90.0,
          capacity: 30,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 10,
        },
        { name: 'Plateia Geral', type: SectorType.GENERAL_ADMISSION, price: 60.0, capacity: 200 },
      ],
    },
    {
      id: 'demo-jazz-e-blues-na-lapa',
      title: 'Noite do Jazz & Blues na Lapa',
      description:
        'Uma celebração intimista e vibrante das raízes do Jazz tradicional e Blues clássico sob a mítica lona do Circo Voador, no coração boêmio da Lapa carioca. O evento reúne virtuosos instrumentistas, cantores convidados, cartas de coquetelaria autoral premiada e mesas bistrô para uma noite sofisticada voltada ao público apreciador de boa música e gastronomia noturna refinada.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=1600&q=80',
      locationName: 'Circo Voador',
      street: 'Rua dos Arcos',
      number: 'S/N',
      neighborhood: 'Lapa',
      city: 'Rio de Janeiro, RJ',
      ...getFutureDate(6, 21, 30, 3.5, 1), // Em 6 dias
      isAdult: true,
      sectors: [
        { name: 'Ingresso Geral Lote 1', type: SectorType.GENERAL_ADMISSION, price: 90.0, capacity: 250 },
        {
          name: 'Mesa Bistrô Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 180.0,
          capacity: 16,
          rows: ['A', 'B'],
          seatsPerRow: 8,
        },
      ],
    },
    {
      id: 'demo-drive-in-de-volta-para-o-futuro',
      title: 'Cine Drive-In Noturno: De Volta Para o Futuro',
      description:
        'Reviva a magia e nostalgia dos anos oitenta no histórico e emblemático Cine Drive-in de Brasília, o mais tradicional cinema ao ar livre em operação contínua da América Latina. Assista à lendária aventura de Marty McFly e Doc Brown no conforto do seu veículo, com transmissão de áudio FM estéreo de alta fidelidade e serviço exclusivo de lanchonete retrô entregue diretamente no carro.',
      category: EventCategory.MOVIE,
      bannerUrl: 'https://images.unsplash.com/photo-1518676590629-3dcbd9c5a5c9?w=1600&q=80',
      locationName: 'Cine Drive-in Brasília',
      street: 'Centro Desportivo Presidente Médici (SRPN)',
      number: 'S/N',
      neighborhood: 'Asa Norte',
      city: 'Brasília, DF',
      ...getFutureDate(7, 20, 30, 2.25, 1), // Em 7 dias
      isAdult: false,
      sectors: [
        { name: 'Vaga Carro (Até 4 Pessoas)', type: SectorType.GENERAL_ADMISSION, price: 65.0, capacity: 120 },
        { name: 'Vaga Front Row Carro VIP', type: SectorType.GENERAL_ADMISSION, price: 95.0, capacity: 30 },
      ],
    },
    {
      id: 'demo-horror-sci-fi-cinefest',
      title: 'Horror & Sci-Fi CineFest 2026',
      description:
        'O tradicional festival dedicado ao cinema de gênero desembarca no histórico Cine Petra Belas Artes para noites eletrizantes de horror psicológico, ficção científica cult e maratonas noitão madrugada adentro. Com debates com diretores, exibição de cópias restauradas em altíssima definição e experiências imersivas no lobby, esta edição será inesquecível para todos os amantes da sétima arte.',
      category: EventCategory.FESTIVAL,
      bannerUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1600&q=80',
      locationName: 'Cine Petra Belas Artes',
      street: 'Rua da Consolação',
      number: '2423',
      neighborhood: 'Consolação',
      city: 'São Paulo, SP',
      ...getFutureDate(8, 18, 30, 8, 1), // Em 8 dias
      isAdult: true,
      sectors: [
        { name: 'Passaporte Festival Completo', type: SectorType.GENERAL_ADMISSION, price: 130.0, capacity: 180 },
        {
          name: 'Poltronas VIP Sala 1',
          type: SectorType.NUMBERED_SEATS,
          price: 65.0,
          capacity: 24,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 8,
        },
      ],
    },
    {
      id: 'demo-maratona-senhor-dos-aneis',
      title: 'Maratona O Senhor dos Anéis: Versão Estendida 4K',
      description:
        'A lendária trilogia épica dirigida por Peter Jackson retorna às telonas em resolução 4K HDR e som imersivo Dolby Atmos no clássico cinema cult Estação NET Botafogo. Serão exibidas em sequência as versões estendidas completas com cenas extras exclusivas, permitindo que os fãs mergulhem profundamente na fantástica jornada pela Terra-média com qualidade audiovisual cinematográfica máxima.',
      category: EventCategory.MOVIE,
      bannerUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1600&q=80',
      locationName: 'Estação NET Botafogo',
      street: 'Rua Voluntários da Pátria',
      number: '88',
      neighborhood: 'Botafogo',
      city: 'Rio de Janeiro, RJ',
      ...getFutureDate(10, 14, 0, 12, 1), // Em 10 dias
      isAdult: false,
      sectors: [
        {
          name: 'Poltrona Premium Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 85.0,
          capacity: 24,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 8,
        },
        {
          name: 'Poltrona Meia / Solidário',
          type: SectorType.NUMBERED_SEATS,
          price: 45.0,
          capacity: 16,
          rows: ['D', 'E'],
          seatsPerRow: 8,
        },
      ],
    },
    {
      id: 'demo-sunset-electronic-beats',
      title: 'Sunset Electronic Beats & DJ Sets',
      description:
        'Mais de dez horas ininterruptas de celebração ao som do melhor do Melodic Techno, Progressive House e Deep House no cenário paradisíaco da Pedreira Paulo Leminski. Com cenografia monumental inspirada nos maiores festivais europeus, DJs de renome internacional, open bar premium no setor VIP e praça gastronômica noturna, este é o evento eletrônico definitivo da temporada.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1600&q=80',
      locationName: 'Pedreira Paulo Leminski',
      street: 'Rua João Gava',
      number: '970',
      neighborhood: 'Abranches',
      city: 'Curitiba, PR',
      ...getFutureDate(12, 16, 0, 10, 1), // Em 12 dias
      isAdult: true,
      sectors: [
        { name: 'Pista Sunset', type: SectorType.GENERAL_ADMISSION, price: 140.0, capacity: 400 },
        { name: 'Backstage VIP Open Bar', type: SectorType.GENERAL_ADMISSION, price: 380.0, capacity: 100 },
      ],
    },
    {
      id: 'demo-bahia-sonora',
      title: 'Bahia Sonora: Festival de Ritmos Brasileiros',
      description:
        'Uma celebração contagiante da rica herança musical afro-brasileira no palco sagrado da Concha Acústica do Teatro Castro Alves em Salvador. O festival une apresentações consagradas de samba-reggae, axé raiz, MPB contemporânea e blocos afro tradicionais, proporcionando uma experiência cultural intensa, cheia de energia positiva e com estrutura de excelência para o público.',
      category: EventCategory.FESTIVAL,
      bannerUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=1600&q=80',
      locationName: 'Concha Acústica do Teatro Castro Alves',
      street: 'Praça Dois de Julho',
      number: 'S/N',
      neighborhood: 'Campo Grande',
      city: 'Salvador, BA',
      ...getFutureDate(15, 17, 0, 8, 1), // Em 15 dias
      isAdult: false,
      sectors: [
        { name: 'Plateia Arquibancada', type: SectorType.GENERAL_ADMISSION, price: 95.0, capacity: 500 },
        { name: 'Camarote Front TCA', type: SectorType.GENERAL_ADMISSION, price: 210.0, capacity: 150 },
      ],
    },
    {
      id: 'demo-nando-reis-e-paralamas',
      title: 'Nando Reis & Os Paralamas do Sucesso',
      description:
        'Dois dos maiores ícones da história do pop rock brasileiro dividem o palco do lendário Auditório Araújo Vianna em Porto Alegre para um show histórico e emocionante. Uma noite repleta de poesia, guitarras marcantes e refrões inesquecíveis que atravessaram gerações, contando com produção técnica impecável e setores planejados para total conforto e visão panorâmica da plateia.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=1600&q=80',
      locationName: 'Auditório Araújo Vianna',
      street: 'Avenida Osvaldo Aranha',
      number: '685',
      neighborhood: 'Bom Fim',
      city: 'Porto Alegre, RS',
      ...getFutureDate(20, 21, 0, 3, 1), // Em 20 dias
      isAdult: false,
      sectors: [
        {
          name: 'Plateia Baixa Central',
          type: SectorType.NUMBERED_SEATS,
          price: 180.0,
          capacity: 24,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 8,
        },
        {
          name: 'Plateia Alta Lateral',
          type: SectorType.NUMBERED_SEATS,
          price: 130.0,
          capacity: 16,
          rows: ['A', 'B'],
          seatsPerRow: 8,
        },
        { name: 'Pista Lateral', type: SectorType.GENERAL_ADMISSION, price: 90.0, capacity: 200 },
      ],
    },
    {
      id: 'demo-violao-brasileiro',
      title: 'Violão Brasileiro: Noite de Choro e Samba',
      description:
        'Violão de sete cordas, cavaquinho, flauta e pandeiro conduzem uma noite dedicada ao choro e ao samba de raiz. O repertório parte de Pixinguinha e Ernesto Nazareth, passa por Cartola e termina em roda aberta, com os músicos no centro do palco. Na Casa Natura Musical, em Pinheiros, a plateia fica perto o bastante para acompanhar cada dedilhado.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=1600&q=80',
      locationName: 'Casa Natura Musical',
      street: 'Rua Artur de Azevedo',
      number: '2134',
      neighborhood: 'Pinheiros',
      city: 'São Paulo, SP',
      ...getFutureDate(9, 20, 30, 2.5, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Mesa Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 140.0,
          capacity: 24,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 8,
        },
        { name: 'Pista', type: SectorType.GENERAL_ADMISSION, price: 70.0, capacity: 250 },
      ],
    },
    {
      id: 'demo-nosferatu-ao-vivo',
      title: 'Nosferatu com Trilha Sonora ao Vivo',
      description:
        'O vampiro de F. W. Murnau volta à tela com piano, violoncelo e percussão tocados ao vivo, em diálogo com as sombras do expressionismo alemão. A sessão acontece na Cinemateca Brasileira, instalada no antigo matadouro da Vila Clementino, e começa com uma breve apresentação sobre o cinema mudo. Cópia com intertítulos em português e lugares marcados.',
      category: EventCategory.MOVIE,
      bannerUrl: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=1600&q=80',
      locationName: 'Cinemateca Brasileira',
      street: 'Largo Senador Raul Cardoso',
      number: '207',
      neighborhood: 'Vila Clementino',
      city: 'São Paulo, SP',
      ...getFutureDate(11, 20, 0, 2, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Poltrona Central',
          type: SectorType.NUMBERED_SEATS,
          price: 60.0,
          capacity: 40,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 10,
        },
        {
          name: 'Poltrona Lateral',
          type: SectorType.NUMBERED_SEATS,
          price: 40.0,
          capacity: 16,
          rows: ['E', 'F'],
          seatsPerRow: 8,
        },
      ],
    },
    {
      id: 'demo-lago-dos-cisnes',
      title: 'O Lago dos Cisnes',
      description:
        'Odette, Odile e o príncipe Siegfried ganham o palco do Teatro Guaíra na versão integral do balé de Tchaikovsky, em quatro atos com dois intervalos. O corpo de baile sustenta os quadros brancos à beira do lago, enquanto o terceiro ato reúne as danças de corte e o célebre pas de deux do cisne negro. Uma boa porta de entrada para quem nunca assistiu a um balé completo.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1508807526345-15e9b5f4eaff?w=1600&q=80',
      locationName: 'Teatro Guaíra',
      street: 'Rua XV de Novembro',
      number: '971',
      neighborhood: 'Centro',
      city: 'Curitiba, PR',
      ...getFutureDate(14, 19, 0, 2.5, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Plateia',
          type: SectorType.NUMBERED_SEATS,
          price: 220.0,
          capacity: 40,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 10,
        },
        {
          name: 'Primeiro Balcão',
          type: SectorType.NUMBERED_SEATS,
          price: 150.0,
          capacity: 30,
          rows: ['E', 'F', 'G'],
          seatsPerRow: 10,
        },
        { name: 'Segundo Balcão', type: SectorType.GENERAL_ADMISSION, price: 80.0, capacity: 200 },
      ],
    },
    {
      id: 'demo-festival-das-cores',
      title: 'Festival das Cores',
      description:
        'Uma tarde ao ar livre em que cada hora termina com uma nuvem de pó colorido lançada pelo público. Entre um lançamento e outro, DJs, oficinas de percussão e aulas abertas de dança ocupam o gramado do Parque Villa-Lobos. O pó é atóxico e sai com água, mas vale ir de roupa clara, levar óculos de sol e guardar uma muda de camiseta na mochila.',
      category: EventCategory.FESTIVAL,
      bannerUrl: 'https://images.unsplash.com/photo-1496024840928-4c417adf211d?w=1600&q=80',
      locationName: 'Parque Villa-Lobos',
      street: 'Avenida Professor Fonseca Rodrigues',
      number: '2001',
      neighborhood: 'Alto de Pinheiros',
      city: 'São Paulo, SP',
      ...getFutureDate(17, 13, 0, 7, 1),
      isAdult: false,
      sectors: [
        { name: 'Passe do Dia', type: SectorType.GENERAL_ADMISSION, price: 60.0, capacity: 600 },
        { name: 'Passe com Kit de Cores', type: SectorType.GENERAL_ADMISSION, price: 95.0, capacity: 300 },
      ],
    },
    {
      id: 'demo-improviso-na-hora',
      title: 'Improviso na Hora: Comédia sem Roteiro',
      description:
        'Nada está escrito: a plateia sugere lugares, profissões e segredos, e o elenco monta as cenas ali mesmo. Jogos rápidos de improviso abrem a noite, e uma história longa, construída com tudo o que surgiu antes, fecha a apresentação. No palco do Teatro Riachuelo Rio, vizinho ao Passeio Público, nenhuma sessão se repete. Humor adulto, com participação voluntária.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=1600&q=80',
      locationName: 'Teatro Riachuelo Rio',
      street: 'Rua do Passeio',
      number: '38',
      neighborhood: 'Centro',
      city: 'Rio de Janeiro, RJ',
      ...getFutureDate(18, 21, 0, 1.5, 1),
      isAdult: true,
      sectors: [
        {
          name: 'Plateia Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 90.0,
          capacity: 30,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 10,
        },
        { name: 'Balcão Livre', type: SectorType.GENERAL_ADMISSION, price: 50.0, capacity: 150 },
      ],
    },
    {
      id: 'demo-noite-do-metal',
      title: 'Guitarras em Fúria: Noite do Metal',
      description:
        'Três bandas independentes dividem a madrugada do Opinião, na Cidade Baixa, em um percurso que vai do heavy tradicional ao thrash e ao death metal. Os amplificadores ficam no talo, os intervalos são curtos e há espaço reservado para a roda em frente ao palco. A banca de discos e camisetas dos grupos abre junto com os portões e funciona até o último acorde.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=1600&q=80',
      locationName: 'Opinião',
      street: 'Rua José do Patrocínio',
      number: '834',
      neighborhood: 'Cidade Baixa',
      city: 'Porto Alegre, RS',
      ...getFutureDate(23, 22, 0, 4, 2),
      isAdult: true,
      sectors: [
        { name: 'Pista', type: SectorType.GENERAL_ADMISSION, price: 80.0, capacity: 450 },
        { name: 'Mezanino', type: SectorType.GENERAL_ADMISSION, price: 130.0, capacity: 100 },
      ],
    },
    {
      id: 'demo-metropolis-restaurado',
      title: 'Metrópolis: Sessão Restaurada',
      description:
        'A cidade vertical de Fritz Lang reaparece em cópia restaurada, com cenas que passaram décadas desaparecidas e a partitura original de Gottfried Huppertz. A tela ampla do Cine Brasília, na Asa Sul, favorece os cenários monumentais e a multidão de operários em marcha. Após o filme, uma conversa aborda a influência da obra na ficção científica e na arquitetura.',
      category: EventCategory.MOVIE,
      bannerUrl: 'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?w=1600&q=80',
      locationName: 'Cine Brasília',
      street: 'EQS 106/107',
      number: 'S/N',
      neighborhood: 'Asa Sul',
      city: 'Brasília, DF',
      ...getFutureDate(25, 19, 0, 2.5, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Poltrona Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 40.0,
          capacity: 40,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 10,
        },
        { name: 'Plateia Livre', type: SectorType.GENERAL_ADMISSION, price: 24.0, capacity: 180 },
      ],
    },
    {
      id: 'demo-festival-da-cerveja',
      title: 'Festival da Cerveja Artesanal',
      description:
        'Pequenos produtores do Vale do Itajaí servem pilsens, weizenbiers, IPAs e receitas com frutas da região nos pavilhões do Parque Vila Germânica. Mestres cervejeiros explicam malte, lúpulo e fermentação em rodas de degustação ao longo do dia, enquanto bandinhas típicas se revezam no salão. A cozinha acompanha com marreco recheado, joelho de porco e cuca.',
      category: EventCategory.FESTIVAL,
      bannerUrl: 'https://images.unsplash.com/photo-1575037614876-c38a4d44f5b8?w=1600&q=80',
      locationName: 'Parque Vila Germânica',
      street: 'Rua Alberto Stein',
      number: '199',
      neighborhood: 'Velha',
      city: 'Blumenau, SC',
      ...getFutureDate(28, 12, 0, 10, 1),
      isAdult: true,
      sectors: [
        { name: 'Entrada com Caneca', type: SectorType.GENERAL_ADMISSION, price: 55.0, capacity: 600 },
        { name: 'Passe Degustação', type: SectorType.GENERAL_ADMISSION, price: 160.0, capacity: 150 },
      ],
    },
    {
      id: 'demo-dom-casmurro',
      title: 'Dom Casmurro: O Julgamento de Capitu',
      description:
        'Bentinho sobe ao banco das testemunhas e tenta convencer o público de que foi traído. A montagem transforma o romance de Machado de Assis em um tribunal, no qual Capitu, enfim, pode responder às acusações do marido. No Theatro São Pedro, em Porto Alegre, os espectadores recebem uma cédula na entrada e votam no veredito antes da última cena.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1539964604210-db87088e0c2c?w=1600&q=80',
      locationName: 'Theatro São Pedro',
      street: 'Praça Marechal Deodoro',
      number: 'S/N',
      neighborhood: 'Centro Histórico',
      city: 'Porto Alegre, RS',
      ...getFutureDate(31, 20, 0, 2, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Plateia',
          type: SectorType.NUMBERED_SEATS,
          price: 110.0,
          capacity: 30,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 10,
        },
        {
          name: 'Camarote Central',
          type: SectorType.NUMBERED_SEATS,
          price: 140.0,
          capacity: 16,
          rows: ['D', 'E'],
          seatsPerRow: 8,
        },
        { name: 'Galeria', type: SectorType.GENERAL_ADMISSION, price: 40.0, capacity: 100 },
      ],
    },
    {
      id: 'demo-piano-a-luz-de-velas',
      title: 'Piano à Luz de Velas: Chopin e Debussy',
      description:
        'Um piano de cauda, dezenas de velas cenográficas e nenhum outro refletor. O recital reúne noturnos e baladas de Chopin na primeira parte e, na segunda, prelúdios de Debussy, entre eles Clair de Lune, da Suíte Bergamasque. A sala neoclássica do Teatro de Santa Isabel, no Recife, pede silêncio: celulares desligados e entrada apenas entre uma peça e outra.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=1600&q=80',
      locationName: 'Teatro de Santa Isabel',
      street: 'Praça da República',
      number: 'S/N',
      neighborhood: 'Santo Antônio',
      city: 'Recife, PE',
      ...getFutureDate(35, 20, 0, 1.5, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Plateia',
          type: SectorType.NUMBERED_SEATS,
          price: 130.0,
          capacity: 32,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 8,
        },
        {
          name: 'Frisa',
          type: SectorType.NUMBERED_SEATS,
          price: 95.0,
          capacity: 16,
          rows: ['E', 'F'],
          seatsPerRow: 8,
        },
      ],
    },
    {
      id: 'demo-mostra-de-curtas',
      title: 'Mostra de Curtas Brasileiros',
      description:
        'Ficção, documentário e animação feitos em diferentes regiões do país compõem dois programas de curtas, com pausa para café entre eles. Os vitrais e o salão do Cinema São Luiz, às margens do Capibaribe, recebem também parte das equipes, que comentam os filmes ao final de cada bloco. O público escolhe seu curta preferido em votação na saída da sala.',
      category: EventCategory.MOVIE,
      bannerUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1600&q=80',
      locationName: 'Cinema São Luiz',
      street: 'Rua da Aurora',
      number: '175',
      neighborhood: 'Boa Vista',
      city: 'Recife, PE',
      ...getFutureDate(38, 18, 0, 4, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Poltrona Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 30.0,
          capacity: 36,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 12,
        },
        { name: 'Plateia Livre', type: SectorType.GENERAL_ADMISSION, price: 20.0, capacity: 220 },
      ],
    },
    {
      id: 'demo-pulsar-eletronica',
      title: 'Pulsar: Festival de Música Eletrônica',
      description:
        'Do meio da tarde à madrugada, dois palcos montados na Marina da Glória alternam house, techno e drum and bass diante da Baía de Guanabara. O palco voltado para a água recebe os sets mais melódicos durante o pôr do sol; o outro, coberto, concentra a pista pesada da madrugada. Há pontos gratuitos de água, área de descanso e guarda-volumes.',
      category: EventCategory.FESTIVAL,
      bannerUrl: 'https://images.unsplash.com/photo-1481162854517-d9e353af153d?w=1600&q=80',
      locationName: 'Marina da Glória',
      street: 'Avenida Infante Dom Henrique',
      number: 'S/N',
      neighborhood: 'Glória',
      city: 'Rio de Janeiro, RJ',
      ...getFutureDate(42, 16, 0, 12, 2),
      isAdult: true,
      sectors: [
        { name: 'Pista', type: SectorType.GENERAL_ADMISSION, price: 180.0, capacity: 600 },
        { name: 'Pista Premium', type: SectorType.GENERAL_ADMISSION, price: 290.0, capacity: 250 },
        { name: 'Lounge Vista Mar', type: SectorType.GENERAL_ADMISSION, price: 400.0, capacity: 80 },
      ],
    },
    {
      id: 'demo-corpo-em-movimento',
      title: 'Corpo em Movimento: Dança Contemporânea',
      description:
        'Seis bailarinos investigam peso, queda e equilíbrio em uma coreografia sem narrativa, construída a partir de gestos do cotidiano. A trilha mistura sons do mar de Iracema, captados perto do teatro, com percussão executada em cena. Depois da apresentação no Centro Dragão do Mar, o grupo volta ao palco para conversar com o público sobre o processo de criação.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1547153760-18fc86324498?w=1600&q=80',
      locationName: 'Centro Dragão do Mar de Arte e Cultura',
      street: 'Rua Dragão do Mar',
      number: '81',
      neighborhood: 'Praia de Iracema',
      city: 'Fortaleza, CE',
      ...getFutureDate(46, 19, 30, 1.5, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Plateia Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 50.0,
          capacity: 30,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 10,
        },
        { name: 'Arquibancada Livre', type: SectorType.GENERAL_ADMISSION, price: 30.0, capacity: 80 },
      ],
    },
    {
      id: 'demo-nona-sinfonia',
      title: 'Nona Sinfonia de Beethoven',
      description:
        'Orquestra, coro e quatro solistas interpretam a última sinfonia concluída por Beethoven, do início quase sussurrado à Ode à Alegria, com versos de Schiller. O concerto ocupa a Sala São Paulo, erguida no antigo jardim interno da estação Júlio Prestes, cujo forro móvel ajusta a acústica a cada programa. Um comentário de vinte minutos sobre a obra antecede a música.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1519683109079-d5f539e1542f?w=1600&q=80',
      locationName: 'Sala São Paulo',
      street: 'Praça Júlio Prestes',
      number: '16',
      neighborhood: 'Campos Elíseos',
      city: 'São Paulo, SP',
      ...getFutureDate(50, 20, 30, 2, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Plateia Central',
          type: SectorType.NUMBERED_SEATS,
          price: 240.0,
          capacity: 40,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 10,
        },
        {
          name: 'Balcão Mezanino',
          type: SectorType.NUMBERED_SEATS,
          price: 160.0,
          capacity: 24,
          rows: ['E', 'F', 'G'],
          seatsPerRow: 8,
        },
        {
          name: 'Coro',
          type: SectorType.NUMBERED_SEATS,
          price: 75.0,
          capacity: 20,
          rows: ['H', 'I'],
          seatsPerRow: 10,
        },
      ],
    },
    {
      id: 'demo-noitao-do-terror',
      title: 'Noitão do Terror',
      description:
        'Três longas de terror em sequência, das onze da noite ao começo da manhã, com títulos revelados somente quando as luzes se apagam. A seleção cruza casa mal-assombrada, monstro de efeitos práticos e um suspense sobrenatural para os mais resistentes. O Cine Passeio, no centro de Curitiba, serve café nos intervalos e pão quente para quem chegar acordado ao fim.',
      category: EventCategory.MOVIE,
      bannerUrl: 'https://images.unsplash.com/photo-1535016120720-40c646be5580?w=1600&q=80',
      locationName: 'Cine Passeio',
      street: 'Rua Riachuelo',
      number: '410',
      neighborhood: 'Centro',
      city: 'Curitiba, PR',
      ...getFutureDate(54, 23, 0, 6.5, 1),
      isAdult: true,
      sectors: [
        {
          name: 'Poltrona Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 70.0,
          capacity: 32,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 8,
        },
        {
          name: 'Pufe na Primeira Fila',
          type: SectorType.NUMBERED_SEATS,
          price: 55.0,
          capacity: 16,
          rows: ['E'],
          seatsPerRow: 16,
        },
      ],
    },
    {
      id: 'demo-a-flauta-magica',
      title: 'A Flauta Mágica: Ópera de Mozart',
      description:
        'O príncipe Tamino e o passarinheiro Papageno atravessam provas de silêncio, fogo e água para resgatar Pamina na última ópera que Mozart viu estrear. Cantada em alemão, com legendas em português, a encenação leva pássaros e folhagens amazônicas aos figurinos. A cúpula do Teatro Amazonas, em Manaus, emoldura a famosa ária da Rainha da Noite.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1516307365426-bea591f05011?w=1600&q=80',
      locationName: 'Teatro Amazonas',
      street: 'Largo de São Sebastião',
      number: 'S/N',
      neighborhood: 'Centro',
      city: 'Manaus, AM',
      ...getFutureDate(60, 19, 0, 3, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Plateia',
          type: SectorType.NUMBERED_SEATS,
          price: 280.0,
          capacity: 40,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 10,
        },
        {
          name: 'Camarote de Primeira Ordem',
          type: SectorType.NUMBERED_SEATS,
          price: 350.0,
          capacity: 16,
          rows: ['E', 'F'],
          seatsPerRow: 8,
        },
        {
          name: 'Camarote de Terceira Ordem',
          type: SectorType.NUMBERED_SEATS,
          price: 120.0,
          capacity: 20,
          rows: ['G', 'H'],
          seatsPerRow: 10,
        },
      ],
    },
    {
      id: 'demo-folk-e-blues-na-praca',
      title: 'Folk & Blues na Praça',
      description:
        'Gaita, banjo, viola caipira e guitarra slide se encontram diante do prédio histórico da Praça da Estação, no centro de Belo Horizonte. A programação começa com oficinas de gaita para iniciantes, segue com duplas acústicas e deixa as bandas elétricas para a noite. Food trucks servem pratos mineiros, e o público pode levar canga para sentar no chão da praça.',
      category: EventCategory.FESTIVAL,
      bannerUrl: 'https://images.unsplash.com/photo-1521337581100-8ca9a73a5f79?w=1600&q=80',
      locationName: 'Praça da Estação',
      street: 'Praça Rui Barbosa',
      number: 'S/N',
      neighborhood: 'Centro',
      city: 'Belo Horizonte, MG',
      ...getFutureDate(65, 15, 0, 7, 1),
      isAdult: false,
      sectors: [
        { name: 'Passe do Dia', type: SectorType.GENERAL_ADMISSION, price: 45.0, capacity: 550 },
        { name: 'Área Coberta', type: SectorType.GENERAL_ADMISSION, price: 110.0, capacity: 120 },
      ],
    },
    {
      id: 'demo-vozes-do-soul',
      title: 'Vozes do Soul: Noite de Black Music',
      description:
        'Metais afiados, coro de três vozes e baixo marcado recriam o clima dos bailes black que movimentaram as periferias paulistanas nos anos setenta. O roteiro costura clássicos do soul americano a grooves brasileiros, com discotecagem em vinil antes e depois do show. No Cine Joia, antigo cinema da Liberdade, a pista inclinada garante boa visão até do fundo.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1600&q=80',
      locationName: 'Cine Joia',
      street: 'Praça Carlos Gomes',
      number: '82',
      neighborhood: 'Liberdade',
      city: 'São Paulo, SP',
      ...getFutureDate(70, 21, 30, 3, 1),
      isAdult: true,
      sectors: [
        { name: 'Pista', type: SectorType.GENERAL_ADMISSION, price: 100.0, capacity: 400 },
        { name: 'Camarote', type: SectorType.GENERAL_ADMISSION, price: 190.0, capacity: 80 },
      ],
    },
    {
      id: 'demo-viagem-a-lua',
      title: 'Viagem à Lua e Outros Clássicos de Méliès',
      description:
        'O foguete cravado no olho da Lua abre uma seleção de filmes curtos de Georges Méliès, o mágico que levou truques de palco para o cinema. Um pianista acompanha as projeções, e um narrador comenta as trucagens, como faziam os apresentadores da época. A sessão na Cinemateca Capitólio, em Porto Alegre, funciona bem para crianças a partir de seis anos.',
      category: EventCategory.MOVIE,
      bannerUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=1600&q=80',
      locationName: 'Cinemateca Capitólio',
      street: 'Rua Demétrio Ribeiro',
      number: '1085',
      neighborhood: 'Centro Histórico',
      city: 'Porto Alegre, RS',
      ...getFutureDate(76, 17, 0, 2, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Poltrona Numerada',
          type: SectorType.NUMBERED_SEATS,
          price: 32.0,
          capacity: 36,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 9,
        },
        { name: 'Plateia Livre', type: SectorType.GENERAL_ADMISSION, price: 20.0, capacity: 80 },
      ],
    },
    {
      id: 'demo-brasil-em-danca',
      title: 'Brasil em Dança: Espetáculo Folclórico',
      description:
        'Carimbó, frevo, maracatu, chula e jongo se sucedem em um espetáculo que percorre o país pelas danças populares, com músicos e bailarinos dividindo a cena. Saias rodadas, estandartes e tambores enchem o palco do Theatro da Paz, em Belém, e a abertura é reservada ao siriá paraense. No encerramento, o elenco desce até a plateia e convida todos para a roda.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1545959570-a94084071b5d?w=1600&q=80',
      locationName: 'Theatro da Paz',
      street: 'Rua da Paz',
      number: 'S/N',
      neighborhood: 'Campina',
      city: 'Belém, PA',
      ...getFutureDate(82, 20, 0, 2, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Plateia',
          type: SectorType.NUMBERED_SEATS,
          price: 90.0,
          capacity: 36,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 12,
        },
        {
          name: 'Varanda',
          type: SectorType.NUMBERED_SEATS,
          price: 70.0,
          capacity: 20,
          rows: ['D', 'E'],
          seatsPerRow: 10,
        },
        { name: 'Paraíso', type: SectorType.GENERAL_ADMISSION, price: 25.0, capacity: 120 },
      ],
    },
    {
      id: 'demo-sabores-do-cerrado',
      title: 'Sabores do Cerrado: Festival Gastronômico',
      description:
        'Pequi, baru, cagaita e guariroba guiam o cardápio de cozinheiros goianos, que preparam desde o empadão tradicional até sobremesas com frutos nativos. No Centro de Convenções de Goiânia, produtores rurais vendem direto ao público e ensinam a reconhecer cada ingrediente. As aulas de cozinha ocorrem ao longo do dia, ao som de modas de viola, com espaço para crianças.',
      category: EventCategory.FESTIVAL,
      bannerUrl: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=1600&q=80',
      locationName: 'Centro de Convenções de Goiânia',
      street: 'Rua 4',
      number: '1400',
      neighborhood: 'Setor Central',
      city: 'Goiânia, GO',
      ...getFutureDate(90, 11, 0, 9, 1),
      isAdult: false,
      sectors: [
        { name: 'Entrada Geral', type: SectorType.GENERAL_ADMISSION, price: 25.0, capacity: 600 },
        { name: 'Passe com Cinco Pratos', type: SectorType.GENERAL_ADMISSION, price: 120.0, capacity: 250 },
        {
          name: 'Aula de Cozinha',
          type: SectorType.NUMBERED_SEATS,
          price: 210.0,
          capacity: 24,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 8,
        },
      ],
    },
    {
      id: 'demo-rima-e-batida',
      title: 'Rima & Batida: Noite do Rap Nacional',
      description:
        'Batalha de rimas, DJs e shows de artistas da cena cearense ocupam a área externa do Marina Park, à beira-mar, em Fortaleza. A noite começa com dezesseis MCs em duelos decididos no grito da plateia e avança para apresentações de rap, trap e boom bap com banda ao vivo. Um mural de grafite é pintado durante o evento e fica pronto antes da última música.',
      category: EventCategory.SHOW,
      bannerUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1600&q=80',
      locationName: 'Marina Park',
      street: 'Avenida Presidente Castelo Branco',
      number: '400',
      neighborhood: 'Moura Brasil',
      city: 'Fortaleza, CE',
      ...getFutureDate(98, 21, 0, 4, 2),
      isAdult: true,
      sectors: [
        { name: 'Pista', type: SectorType.GENERAL_ADMISSION, price: 65.0, capacity: 600 },
        { name: 'Front Stage', type: SectorType.GENERAL_ADMISSION, price: 125.0, capacity: 200 },
      ],
    },
    {
      id: 'demo-o-garoto-com-orquestra',
      title: 'O Garoto: Chaplin com Orquestra',
      description:
        'O vagabundo de Chaplin encontra um bebê abandonado e, sem jeito nenhum, vira pai. Uma orquestra de câmara executa a trilha em sincronia com a projeção, respeitando cada tropeço, perseguição e silêncio do filme. O Cine Theatro Brasil Vallourec, na Praça Sete, em Belo Horizonte, recebe a sessão no início da noite, em horário pensado para famílias.',
      category: EventCategory.MOVIE,
      bannerUrl: 'https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?w=1600&q=80',
      locationName: 'Cine Theatro Brasil Vallourec',
      street: 'Avenida Amazonas',
      number: '315',
      neighborhood: 'Centro',
      city: 'Belo Horizonte, MG',
      ...getFutureDate(105, 18, 30, 1.5, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Plateia',
          type: SectorType.NUMBERED_SEATS,
          price: 85.0,
          capacity: 40,
          rows: ['A', 'B', 'C', 'D'],
          seatsPerRow: 10,
        },
        {
          name: 'Balcão',
          type: SectorType.NUMBERED_SEATS,
          price: 55.0,
          capacity: 30,
          rows: ['E', 'F', 'G'],
          seatsPerRow: 10,
        },
      ],
    },
    {
      id: 'demo-sonho-de-uma-noite-de-verao',
      title: 'Sonho de uma Noite de Verão',
      description:
        'Quatro amantes perdidos, uma trupe de atores desastrados e um duende que troca os encantos movem a comédia de Shakespeare. A montagem transporta a floresta de Atenas para uma mata nordestina, com rabeca e pífano em cena e texto em português próximo da fala atual. A estrutura de ferro e os vitrais do Theatro José de Alencar completam a atmosfera de fábula.',
      category: EventCategory.THEATER,
      bannerUrl: 'https://images.unsplash.com/photo-1574267432553-4b4628081c31?w=1600&q=80',
      locationName: 'Theatro José de Alencar',
      street: 'Rua Liberato Barroso',
      number: '525',
      neighborhood: 'Centro',
      city: 'Fortaleza, CE',
      ...getFutureDate(112, 19, 0, 2.5, 1),
      isAdult: false,
      sectors: [
        {
          name: 'Plateia',
          type: SectorType.NUMBERED_SEATS,
          price: 100.0,
          capacity: 30,
          rows: ['A', 'B', 'C'],
          seatsPerRow: 10,
        },
        {
          name: 'Frisa',
          type: SectorType.NUMBERED_SEATS,
          price: 75.0,
          capacity: 20,
          rows: ['D', 'E'],
          seatsPerRow: 10,
        },
        { name: 'Torrinha', type: SectorType.GENERAL_ADMISSION, price: 20.0, capacity: 100 },
      ],
    },
  ];
}
