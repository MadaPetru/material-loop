import { haversineKm } from '@/lib/geo';
import type { City, Country, County } from '@/lib/types';

export const COUNTRY_RO: Country = {
  id: 'ro',
  code: 'RO',
  name: 'România',
  defaultCurrency: 'RON',
  defaultLocale: 'ro',
};

/** All Romanian counties (județe) + București */
export const COUNTIES: County[] = [
  { id: 'ab', countryId: 'ro', slug: 'alba', name: 'Alba' },
  { id: 'ar', countryId: 'ro', slug: 'arad', name: 'Arad' },
  { id: 'ag', countryId: 'ro', slug: 'arges', name: 'Argeș' },
  { id: 'bc', countryId: 'ro', slug: 'bacau', name: 'Bacău' },
  { id: 'bh', countryId: 'ro', slug: 'bihor', name: 'Bihor' },
  { id: 'bn', countryId: 'ro', slug: 'bistrita-nasaud', name: 'Bistrița-Năsăud' },
  { id: 'bt', countryId: 'ro', slug: 'botosani', name: 'Botoșani' },
  { id: 'bv', countryId: 'ro', slug: 'brasov', name: 'Brașov' },
  { id: 'br', countryId: 'ro', slug: 'braila', name: 'Brăila' },
  { id: 'b', countryId: 'ro', slug: 'bucuresti', name: 'București' },
  { id: 'bz', countryId: 'ro', slug: 'buzau', name: 'Buzău' },
  { id: 'cs', countryId: 'ro', slug: 'caras-severin', name: 'Caraș-Severin' },
  { id: 'cl', countryId: 'ro', slug: 'calarasi', name: 'Călărași' },
  { id: 'cj', countryId: 'ro', slug: 'cluj', name: 'Cluj' },
  { id: 'ct', countryId: 'ro', slug: 'constanta', name: 'Constanța' },
  { id: 'cv', countryId: 'ro', slug: 'covasna', name: 'Covasna' },
  { id: 'db', countryId: 'ro', slug: 'dambovita', name: 'Dâmbovița' },
  { id: 'dj', countryId: 'ro', slug: 'dolj', name: 'Dolj' },
  { id: 'gl', countryId: 'ro', slug: 'galati', name: 'Galați' },
  { id: 'gr', countryId: 'ro', slug: 'giurgiu', name: 'Giurgiu' },
  { id: 'gj', countryId: 'ro', slug: 'gorj', name: 'Gorj' },
  { id: 'hr', countryId: 'ro', slug: 'harghita', name: 'Harghita' },
  { id: 'hd', countryId: 'ro', slug: 'hunedoara', name: 'Hunedoara' },
  { id: 'il', countryId: 'ro', slug: 'ialomita', name: 'Ialomița' },
  { id: 'is', countryId: 'ro', slug: 'iasi', name: 'Iași' },
  { id: 'if', countryId: 'ro', slug: 'ilfov', name: 'Ilfov' },
  { id: 'mm', countryId: 'ro', slug: 'maramures', name: 'Maramureș' },
  { id: 'mh', countryId: 'ro', slug: 'mehedinti', name: 'Mehedinți' },
  { id: 'ms', countryId: 'ro', slug: 'mures', name: 'Mureș' },
  { id: 'nt', countryId: 'ro', slug: 'neamt', name: 'Neamț' },
  { id: 'ot', countryId: 'ro', slug: 'olt', name: 'Olt' },
  { id: 'ph', countryId: 'ro', slug: 'prahova', name: 'Prahova' },
  { id: 'sm', countryId: 'ro', slug: 'satu-mare', name: 'Satu Mare' },
  { id: 'sj', countryId: 'ro', slug: 'salaj', name: 'Sălaj' },
  { id: 'sb', countryId: 'ro', slug: 'sibiu', name: 'Sibiu' },
  { id: 'sv', countryId: 'ro', slug: 'suceava', name: 'Suceava' },
  { id: 'tr', countryId: 'ro', slug: 'teleorman', name: 'Teleorman' },
  { id: 'tm', countryId: 'ro', slug: 'timis', name: 'Timiș' },
  { id: 'tl', countryId: 'ro', slug: 'tulcea', name: 'Tulcea' },
  { id: 'vs', countryId: 'ro', slug: 'vaslui', name: 'Vaslui' },
  { id: 'vl', countryId: 'ro', slug: 'valcea', name: 'Vâlcea' },
  { id: 'vn', countryId: 'ro', slug: 'vrancea', name: 'Vrancea' },
];

type CitySeed = [string, string, string, number, number];

/** Municipii + major orașe nationwide (expandable seed). */
const CITY_SEEDS: CitySeed[] = [
  // Alba
  ['ab-alba-iulia', 'ab', 'Alba Iulia', 46.0667, 23.5833],
  ['ab-sebes', 'ab', 'Sebeș', 45.9556, 23.5667],
  ['ab-aiud', 'ab', 'Aiud', 46.3103, 23.7211],
  ['ab-blaj', 'ab', 'Blaj', 46.175, 23.9167],
  ['ab-cugir', 'ab', 'Cugir', 45.8436, 23.3636],
  ['ab-ocna-mures', 'ab', 'Ocna Mureș', 46.3903, 23.8603],
  ['ab-campeni', 'ab', 'Câmpeni', 46.3625, 23.0458],
  ['ab-abrud', 'ab', 'Abrud', 46.2736, 23.0636],
  // Arad
  ['ar-arad', 'ar', 'Arad', 46.1866, 21.3123],
  ['ar-ineu', 'ar', 'Ineu', 46.4333, 21.8333],
  ['ar-lipova', 'ar', 'Lipova', 46.0906, 21.6919],
  ['ar-pecica', 'ar', 'Pecica', 46.1667, 21.0667],
  ['ar-chisineu-cris', 'ar', 'Chișineu-Criș', 46.5222, 21.5156],
  ['ar-nadlac', 'ar', 'Nădlac', 46.1667, 20.75],
  ['ar-santana', 'ar', 'Sântana', 46.35, 21.5],
  ['ar-curtici', 'ar', 'Curtici', 46.3417, 21.3061],
  // Argeș
  ['ag-pitesti', 'ag', 'Pitești', 44.8565, 24.8692],
  ['ag-campulung', 'ag', 'Câmpulung', 45.2677, 25.0444],
  ['ag-curtea-de-arges', 'ag', 'Curtea de Argeș', 45.1333, 24.6667],
  ['ag-mioveni', 'ag', 'Mioveni', 44.9589, 24.9417],
  ['ag-costesti', 'ag', 'Costești', 44.6697, 24.8806],
  ['ag-topoloveni', 'ag', 'Topoloveni', 44.8069, 25.0839],
  ['ag-stefanesti', 'ag', 'Ștefănești', 44.8667, 24.95],
  // Bacău
  ['bc-bacau', 'bc', 'Bacău', 46.5713, 26.9252],
  ['bc-onesti', 'bc', 'Onești', 46.25, 26.7667],
  ['bc-moinesti', 'bc', 'Moinești', 46.4792, 26.4894],
  ['bc-comanesti', 'bc', 'Comănești', 46.4228, 26.4364],
  ['bc-buhusi', 'bc', 'Buhuși', 46.7153, 26.7042],
  ['bc-darmanesti', 'bc', 'Dărmănești', 46.3703, 26.4794],
  ['bc-slanic-moldova', 'bc', 'Slănic-Moldova', 46.2, 26.4333],
  ['bc-targu-ocna', 'bc', 'Târgu Ocna', 46.2806, 26.6131],
  // Bihor
  ['bh-oradea', 'bh', 'Oradea', 47.0465, 21.9189],
  ['bh-alesd', 'bh', 'Aleșd', 47.0569, 22.3969],
  ['bh-beius', 'bh', 'Beiuș', 46.6667, 22.35],
  ['bh-marghita', 'bh', 'Marghita', 47.35, 22.3333],
  ['bh-salonta', 'bh', 'Salonta', 46.8, 21.65],
  ['bh-sacueni', 'bh', 'Săcueni', 47.35, 22.1],
  ['bh-valealui-mihai', 'bh', 'Valea lui Mihai', 47.5167, 22.1333],
  ['bh-stei', 'bh', 'Ștei', 46.5403, 22.4611],
  ['bh-nucet', 'bh', 'Nucet', 46.4833, 22.5667],
  ['bh-diosig', 'bh', 'Diosig', 47.3, 22.0],
  ['bh-vascau', 'bh', 'Vașcău', 46.4722, 22.4625],
  // Bistrița-Năsăud
  ['bn-bistrita', 'bn', 'Bistrița', 47.1332, 24.5001],
  ['bn-nasaud', 'bn', 'Năsăud', 47.2833, 24.4067],
  ['bn-beclean', 'bn', 'Beclean', 47.1797, 24.1797],
  ['bn-sangeorz-bai', 'bn', 'Sângeorz-Băi', 47.3708, 24.6722],
  // Botoșani
  ['bt-botosani', 'bt', 'Botoșani', 47.7482, 26.6694],
  ['bt-dorohoi', 'bt', 'Dorohoi', 47.95, 26.4],
  ['bt-darabani', 'bt', 'Darabani', 48.1861, 26.5892],
  ['bt-saveni', 'bt', 'Săveni', 47.9533, 26.8589],
  ['bt-flamanzi', 'bt', 'Flămânzi', 47.5644, 26.8725],
  // Brașov (Sinaia lives in Prahova)
  ['bv-brasov', 'bv', 'Brașov', 45.6579, 25.6012],
  ['bv-fagaras', 'bv', 'Făgăraș', 45.8417, 24.9731],
  ['bv-sacele', 'bv', 'Săcele', 45.6175, 25.7114],
  ['bv-codlea', 'bv', 'Codlea', 45.6942, 25.4439],
  ['bv-rasnov', 'bv', 'Râșnov', 45.5931, 25.4603],
  ['bv-zarnesti', 'bv', 'Zărnești', 45.5606, 25.3178],
  ['bv-predeal', 'bv', 'Predeal', 45.5069, 25.575],
  ['bv-victoria', 'bv', 'Victoria', 45.7297, 24.7056],
  // Brăila
  ['br-braila', 'br', 'Brăila', 45.2692, 27.9575],
  ['br-ianca', 'br', 'Ianca', 45.135, 27.4747],
  ['br-insuratei', 'br', 'Însurăței', 44.9167, 27.6167],
  ['br-faurei', 'br', 'Făurei', 45.0833, 27.2667],
  // București (sectors as localities)
  ['b-bucuresti', 'b', 'București', 44.4268, 26.1025],
  ['b-sector-1', 'b', 'Sector 1', 44.469, 26.078],
  ['b-sector-2', 'b', 'Sector 2', 44.452, 26.15],
  ['b-sector-3', 'b', 'Sector 3', 44.42, 26.15],
  ['b-sector-4', 'b', 'Sector 4', 44.392, 26.12],
  ['b-sector-5', 'b', 'Sector 5', 44.4, 26.07],
  ['b-sector-6', 'b', 'Sector 6', 44.438, 26.05],
  // Buzău
  ['bz-buzau', 'bz', 'Buzău', 45.15, 26.8333],
  ['bz-ramnicu-sarat', 'bz', 'Râmnicu Sărat', 45.3833, 27.05],
  ['bz-nehoiu', 'bz', 'Nehoiu', 45.4269, 26.3081],
  ['bz-patarlagele', 'bz', 'Pătârlagele', 45.3189, 26.3597],
  ['bz-pogoanele', 'bz', 'Pogoanele', 44.9167, 27.0],
  // Caraș-Severin
  ['cs-resita', 'cs', 'Reșița', 45.3, 21.8833],
  ['cs-caransebes', 'cs', 'Caransebeș', 45.4167, 22.2167],
  ['cs-bocsa', 'cs', 'Bocșa', 45.3747, 21.7106],
  ['cs-oravita', 'cs', 'Oravița', 45.0325, 21.6856],
  ['cs-moldova-noua', 'cs', 'Moldova Nouă', 44.7233, 21.6667],
  ['cs-anina', 'cs', 'Anina', 45.0917, 21.8533],
  ['cs-baile-herculane', 'cs', 'Băile Herculane', 44.8797, 22.4144],
  // Călărași
  ['cl-calarasi', 'cl', 'Călărași', 44.2, 27.3333],
  ['cl-oltenita', 'cl', 'Oltenița', 44.0833, 26.6333],
  ['cl-budesti', 'cl', 'Budești', 44.2306, 26.45],
  ['cl-fundulea', 'cl', 'Fundulea', 44.4667, 26.5167],
  ['cl-lehliu-gara', 'cl', 'Lehliu Gară', 44.445, 26.8531],
  // Cluj
  ['cj-cluj-napoca', 'cj', 'Cluj-Napoca', 46.7712, 23.6236],
  ['cj-turda', 'cj', 'Turda', 46.5667, 23.7833],
  ['cj-dej', 'cj', 'Dej', 47.1333, 23.8667],
  ['cj-gherla', 'cj', 'Gherla', 47.0333, 23.9167],
  ['cj-campia-turzii', 'cj', 'Câmpia Turzii', 46.5444, 23.8833],
  ['cj-huedin', 'cj', 'Huedin', 46.8667, 23.0333],
  // Constanța
  ['ct-constanta', 'ct', 'Constanța', 44.1598, 28.6348],
  ['ct-medgidia', 'ct', 'Medgidia', 44.25, 28.2667],
  ['ct-mangalia', 'ct', 'Mangalia', 43.8167, 28.5833],
  ['ct-navodari', 'ct', 'Năvodari', 44.3211, 28.6131],
  ['ct-cernavoda', 'ct', 'Cernavodă', 44.3381, 28.0336],
  ['ct-ovidiu', 'ct', 'Ovidiu', 44.2667, 28.5667],
  ['ct-techirghiol', 'ct', 'Techirghiol', 44.05, 28.6],
  ['ct-eforie', 'ct', 'Eforie', 44.0583, 28.6325],
  ['ct-harsova', 'ct', 'Hârșova', 44.6833, 27.95],
  // Covasna
  ['cv-sfantu-gheorghe', 'cv', 'Sfântu Gheorghe', 45.8667, 25.7833],
  ['cv-targu-secuiesc', 'cv', 'Târgu Secuiesc', 45.9833, 26.1333],
  ['cv-covasna', 'cv', 'Covasna', 45.8492, 26.1853],
  ['cv-baraolt', 'cv', 'Baraolt', 46.075, 25.6],
  ['cv-intorsura-buzaului', 'cv', 'Întorsura Buzăului', 45.6728, 26.0342],
  // Dâmbovița
  ['db-targoviste', 'db', 'Târgoviște', 44.9254, 25.4572],
  ['db-moreni', 'db', 'Moreni', 44.9833, 25.6333],
  ['db-pucioasa', 'db', 'Pucioasa', 45.0781, 25.4342],
  ['db-gaesti', 'db', 'Găești', 44.7206, 25.3197],
  ['db-titu', 'db', 'Titu', 44.6622, 25.5756],
  ['db-fieni', 'db', 'Fieni', 45.1222, 25.4056],
  ['db-racari', 'db', 'Răcari', 44.6333, 25.5667],
  // Dolj
  ['dj-craiova', 'dj', 'Craiova', 44.3302, 23.7949],
  ['dj-bailesti', 'dj', 'Băilești', 44.0333, 23.35],
  ['dj-calafat', 'dj', 'Calafat', 43.9911, 22.9356],
  ['dj-filiasi', 'dj', 'Filiași', 44.555, 23.5189],
  ['dj-segarcea', 'dj', 'Segarcea', 44.0919, 23.75],
  ['dj-dabuleni', 'dj', 'Dăbuleni', 43.8, 24.0833],
  // Galați
  ['gl-galati', 'gl', 'Galați', 45.4353, 28.008],
  ['gl-tecuci', 'gl', 'Tecuci', 45.85, 27.4333],
  ['gl-targu-bujor', 'gl', 'Târgu Bujor', 45.8667, 27.9167],
  ['gl-beresti', 'gl', 'Berești', 46.0, 27.9],
  // Giurgiu
  ['gr-giurgiu', 'gr', 'Giurgiu', 43.9037, 25.9699],
  ['gr-bolintin-vale', 'gr', 'Bolintin-Vale', 44.4472, 25.7572],
  ['gr-mihailesti', 'gr', 'Mihăilești', 44.325, 25.9083],
  // Gorj
  ['gj-targu-jiu', 'gj', 'Târgu Jiu', 45.0333, 23.2833],
  ['gj-motru', 'gj', 'Motru', 44.8, 22.9833],
  ['gj-rovinari', 'gj', 'Rovinari', 44.9125, 23.1625],
  ['gj-targu-carbunești', 'gj', 'Târgu Cărbunești', 44.9583, 23.5083],
  ['gj-novaci', 'gj', 'Novaci', 45.1806, 23.6708],
  ['gj-ticleni', 'gj', 'Țicleni', 44.8833, 23.4],
  ['gj-bumbesti-jiu', 'gj', 'Bumbești-Jiu', 45.175, 23.3819],
  // Harghita
  ['hr-miercurea-ciuc', 'hr', 'Miercurea Ciuc', 46.361, 25.8016],
  ['hr-odorheiu', 'hr', 'Odorheiu Secuiesc', 46.3, 25.3],
  ['hr-gheorgheni', 'hr', 'Gheorgheni', 46.7225, 25.6006],
  ['hr-toplita', 'hr', 'Toplița', 46.9236, 25.3542],
  ['hr-cristuru-secuiesc', 'hr', 'Cristuru Secuiesc', 46.2917, 25.0356],
  ['hr-borsec', 'hr', 'Borsec', 46.9667, 25.5667],
  ['hr-baile-tusnad', 'hr', 'Băile Tușnad', 46.1469, 25.8583],
  // Hunedoara
  ['hd-deva', 'hd', 'Deva', 45.8833, 22.9],
  ['hd-hunedoara', 'hd', 'Hunedoara', 45.75, 22.9],
  ['hd-petrosani', 'hd', 'Petroșani', 45.4167, 23.3667],
  ['hd-orastie', 'hd', 'Orăștie', 45.8436, 23.1986],
  ['hd-brad', 'hd', 'Brad', 46.1292, 22.79],
  ['hd-lupeni', 'hd', 'Lupeni', 45.3603, 23.2383],
  ['hd-vulcan', 'hd', 'Vulcan', 45.3708, 23.2917],
  ['hd-petrila', 'hd', 'Petrila', 45.45, 23.4167],
  ['hd-calan', 'hd', 'Călan', 45.7361, 22.9125],
  ['hd-simeria', 'hd', 'Simeria', 45.85, 23.0167],
  // Ialomița
  ['il-slobozia', 'il', 'Slobozia', 44.5633, 27.3667],
  ['il-fetesti', 'il', 'Fetești', 44.3833, 27.8333],
  ['il-urziceni', 'il', 'Urziceni', 44.7167, 26.6333],
  ['il-tandarei', 'il', 'Țăndărei', 44.65, 27.6667],
  ['il-amara', 'il', 'Amara', 44.6167, 27.3167],
  // Iași
  ['is-iasi', 'is', 'Iași', 47.1585, 27.6014],
  ['is-pascani', 'is', 'Pașcani', 47.25, 26.7167],
  ['is-harlau', 'is', 'Hârlău', 47.4278, 26.9111],
  ['is-targu-frumos', 'is', 'Târgu Frumos', 47.2097, 27.0056],
  ['is-podu-iloaiei', 'is', 'Podu Iloaiei', 47.2167, 27.2667],
  // Ilfov
  ['if-voluntari', 'if', 'Voluntari', 44.492, 26.1735],
  ['if-otopeni', 'if', 'Otopeni', 44.55, 26.0833],
  ['if-pantelimon', 'if', 'Pantelimon', 44.45, 26.2],
  ['if-popesti-leordeni', 'if', 'Popești-Leordeni', 44.38, 26.17],
  ['if-bragadiru', 'if', 'Bragadiru', 44.3697, 25.975],
  ['if-buftea', 'if', 'Buftea', 44.5628, 25.845],
  ['if-chitila', 'if', 'Chitila', 44.5083, 25.9822],
  ['if-magurele', 'if', 'Măgurele', 44.35, 26.0333],
  ['if-afumati', 'if', 'Afumați', 44.525, 26.25],
  // Maramureș
  ['mm-baia-mare', 'mm', 'Baia Mare', 47.6667, 23.5833],
  ['mm-sighetu', 'mm', 'Sighetu Marmației', 47.9333, 23.8833],
  ['mm-borsa', 'mm', 'Borșa', 47.6553, 24.6631],
  ['mm-baia-sprie', 'mm', 'Baia Sprie', 47.6611, 23.6889],
  ['mm-viseu-de-sus', 'mm', 'Vișeu de Sus', 47.7111, 24.4264],
  ['mm-targu-lapus', 'mm', 'Târgu Lăpuș', 47.4528, 23.8639],
  ['mm-cavnic', 'mm', 'Cavnic', 47.6531, 23.8736],
  ['mm-seini', 'mm', 'Seini', 47.7486, 23.2856],
  // Mehedinți
  ['mh-drobeta', 'mh', 'Drobeta-Turnu Severin', 44.6313, 22.656],
  ['mh-orsova', 'mh', 'Orșova', 44.725, 22.396],
  ['mh-strehaia', 'mh', 'Strehaia', 44.6222, 23.1972],
  ['mh-vanju-mare', 'mh', 'Vânju Mare', 44.4264, 22.8764],
  ['mh-baia-de-arama', 'mh', 'Baia de Aramă', 45.0, 22.8167],
  // Mureș
  ['ms-targu-mures', 'ms', 'Târgu Mureș', 46.5386, 24.5514],
  ['ms-sighisoara', 'ms', 'Sighișoara', 46.2167, 24.7917],
  ['ms-reghin', 'ms', 'Reghin', 46.7833, 24.7],
  ['ms-tarnaveni', 'ms', 'Târnăveni', 46.3292, 24.2889],
  ['ms-ludus', 'ms', 'Luduș', 46.4778, 24.0961],
  ['ms-iernut', 'ms', 'Iernut', 46.4533, 24.2333],
  ['ms-sovata', 'ms', 'Sovata', 46.5961, 25.0744],
  ['ms-ungheni', 'ms', 'Ungheni', 46.4858, 24.4606],
  // Neamț
  ['nt-piatra-neamt', 'nt', 'Piatra Neamț', 46.927, 26.3705],
  ['nt-roman', 'nt', 'Roman', 46.9167, 26.9167],
  ['nt-targu-neamt', 'nt', 'Târgu Neamț', 47.2025, 26.3586],
  ['nt-bicaz', 'nt', 'Bicaz', 46.9606, 26.0911],
  ['nt-roznov', 'nt', 'Roznov', 46.8356, 26.5117],
  // Olt
  ['ot-slatina', 'ot', 'Slatina', 44.4333, 24.3667],
  ['ot-caracal', 'ot', 'Caracal', 44.1167, 24.35],
  ['ot-balș', 'ot', 'Balș', 44.3531, 24.0992],
  ['ot-corabia', 'ot', 'Corabia', 43.7736, 24.5033],
  ['ot-scornicesti', 'ot', 'Scornicești', 44.5708, 24.55],
  ['ot-draganesti-olt', 'ot', 'Drăgănești-Olt', 44.1667, 24.5333],
  ['ot-potcoava', 'ot', 'Potcoava', 44.4833, 24.65],
  // Prahova
  ['ph-ploiesti', 'ph', 'Ploiești', 44.9469, 26.0365],
  ['ph-campina', 'ph', 'Câmpina', 45.1333, 25.7333],
  ['ph-sinaia', 'ph', 'Sinaia', 45.35, 25.55],
  ['ph-busteni', 'ph', 'Bușteni', 45.4097, 25.5375],
  ['ph-azuga', 'ph', 'Azuga', 45.445, 25.5556],
  ['ph-breaza', 'ph', 'Breaza', 45.1872, 25.6622],
  ['ph-baicoi', 'ph', 'Băicoi', 45.0333, 25.8667],
  ['ph-mizil', 'ph', 'Mizil', 45.0, 26.4406],
  ['ph-urlati', 'ph', 'Urlăți', 45.0, 26.2333],
  ['ph-comarnic', 'ph', 'Comarnic', 45.2511, 25.6411],
  ['ph-valenii-de-munte', 'ph', 'Vălenii de Munte', 45.1861, 26.0397],
  // Satu Mare
  ['sm-satu-mare', 'sm', 'Satu Mare', 47.79, 22.892],
  ['sm-carei', 'sm', 'Carei', 47.6833, 22.4667],
  ['sm-negresti-oas', 'sm', 'Negrești-Oaș', 47.8694, 23.425],
  ['sm-tasnad', 'sm', 'Tășnad', 47.4778, 22.5833],
  ['sm-livada', 'sm', 'Livada', 47.8667, 23.1333],
  ['sm-ardud', 'sm', 'Ardud', 47.6333, 22.8833],
  // Sălaj
  ['sj-zalau', 'sj', 'Zalău', 47.1833, 23.05],
  ['sj-simleu', 'sj', 'Șimleu Silvaniei', 47.2333, 22.8],
  ['sj-jibou', 'sj', 'Jibou', 47.2583, 23.2583],
  ['sj-cehu-silvaniei', 'sj', 'Cehu Silvaniei', 47.4119, 23.1811],
  // Sibiu
  ['sb-sibiu', 'sb', 'Sibiu', 45.7983, 24.1256],
  ['sb-medias', 'sb', 'Mediaș', 46.1667, 24.35],
  ['sb-cisnadie', 'sb', 'Cisnădie', 45.7125, 24.1514],
  ['sb-avrig', 'sb', 'Avrig', 45.7281, 24.375],
  ['sb-agnita', 'sb', 'Agnita', 45.9731, 24.6167],
  ['sb-dumbraveni', 'sb', 'Dumbrăveni', 46.2278, 24.575],
  ['sb-copsa-mica', 'sb', 'Copșa Mică', 46.1125, 24.2333],
  ['sb-ocna-sibiu', 'sb', 'Ocna Sibiului', 45.875, 24.1667],
  // Suceava
  ['sv-suceava', 'sv', 'Suceava', 47.6514, 26.2556],
  ['sv-falticeni', 'sv', 'Fălticeni', 47.4667, 26.3],
  ['sv-radauti', 'sv', 'Rădăuți', 47.85, 25.9167],
  ['sv-campulung-moldovenesc', 'sv', 'Câmpulung Moldovenesc', 47.5306, 25.5667],
  ['sv-vatra-dornei', 'sv', 'Vatra Dornei', 47.35, 25.3667],
  ['sv-gura-humorului', 'sv', 'Gura Humorului', 47.5542, 25.8875],
  ['sv-siret', 'sv', 'Siret', 47.95, 26.0667],
  ['sv-solca', 'sv', 'Solca', 47.7, 25.8333],
  ['sv-brosteni', 'sv', 'Broșteni', 47.2444, 25.6986],
  // Teleorman
  ['tr-alexandria', 'tr', 'Alexandria', 43.9833, 25.3333],
  ['tr-rosciori', 'tr', 'Roșiorii de Vede', 44.1167, 24.9833],
  ['tr-turnu-magurele', 'tr', 'Turnu Măgurele', 43.7514, 24.8708],
  ['tr-zimnicea', 'tr', 'Zimnicea', 43.6536, 25.365],
  ['tr-videle', 'tr', 'Videle', 44.2806, 25.5319],
  // Timiș
  ['tm-timisoara', 'tm', 'Timișoara', 45.7489, 21.2087],
  ['tm-lugoj', 'tm', 'Lugoj', 45.6833, 21.9],
  ['tm-sannicolau', 'tm', 'Sânnicolau Mare', 46.0833, 20.6167],
  ['tm-jimbolia', 'tm', 'Jimbolia', 45.7917, 20.7181],
  ['tm-recas', 'tm', 'Recaș', 45.7986, 21.525],
  ['tm-buzias', 'tm', 'Buziaș', 45.65, 21.6033],
  ['tm-faget', 'tm', 'Făget', 45.8531, 22.1786],
  ['tm-deta', 'tm', 'Deta', 45.3917, 21.225],
  // Tulcea
  ['tl-tulcea', 'tl', 'Tulcea', 45.1667, 28.8],
  ['tl-macin', 'tl', 'Măcin', 45.25, 28.1333],
  ['tl-babadag', 'tl', 'Babadag', 44.8931, 28.7189],
  ['tl-isaccea', 'tl', 'Isaccea', 45.2667, 28.4667],
  ['tl-sulina', 'tl', 'Sulina', 45.1556, 29.6539],
  // Vaslui
  ['vs-vaslui', 'vs', 'Vaslui', 46.6333, 27.7333],
  ['vs-barlad', 'vs', 'Bârlad', 46.2333, 27.6667],
  ['vs-husi', 'vs', 'Huși', 46.6833, 28.0667],
  ['vs-negresti', 'vs', 'Negrești', 46.8389, 27.4417],
  ['vs-murgeni', 'vs', 'Murgeni', 46.2, 28.0167],
  // Vâlcea
  ['vl-ramnicu-valcea', 'vl', 'Râmnicu Vâlcea', 45.1, 24.3667],
  ['vl-dragasani', 'vl', 'Drăgășani', 44.65, 24.2667],
  ['vl-baile-govora', 'vl', 'Băile Govora', 45.0833, 24.2167],
  ['vl-baile-olanesti', 'vl', 'Băile Olănești', 45.2, 24.2333],
  ['vl-calimanesti', 'vl', 'Călimănești', 45.2394, 24.3433],
  ['vl-horezu', 'vl', 'Horezu', 45.1431, 23.9917],
  ['vl-ocnele-mari', 'vl', 'Ocnele Mari', 45.0833, 24.3167],
  ['vl-brezoi', 'vl', 'Brezoi', 45.3444, 24.2417],
  // Vrancea
  ['vn-focsani', 'vn', 'Focșani', 45.7, 27.1833],
  ['vn-adjud', 'vn', 'Adjud', 46.1, 27.1833],
  ['vn-marasesti', 'vn', 'Mărășești', 45.8736, 27.23],
  ['vn-odobești', 'vn', 'Odobești', 45.7667, 27.0667],
  ['vn-panciu', 'vn', 'Panciu', 45.9106, 27.0917],
];

export const CITIES: City[] = CITY_SEEDS.map(([id, countyId, name, lat, lng]) => ({
  id,
  countyId,
  name,
  lat,
  lng,
}));

export function getCounty(id: string) {
  return COUNTIES.find((c) => c.id === id);
}

export function getCity(id: string) {
  return CITIES.find((c) => c.id === id);
}

export function citiesForCounty(countyId: string) {
  return CITIES.filter((c) => c.countyId === countyId).sort((a, b) =>
    a.name.localeCompare(b.name, 'ro')
  );
}

export function formatCityCounty(cityId: string) {
  const city = getCity(cityId);
  if (!city) return 'România';
  const county = getCounty(city.countyId);
  return county ? `${city.name}, ${county.name}` : city.name;
}

/** Closest seeded city to a lat/lng (for auto location from GPS). */
export function nearestCity(lat: number, lng: number) {
  let best: City | null = null;
  let bestKm = Number.POSITIVE_INFINITY;
  for (const city of CITIES) {
    const km = haversineKm(lat, lng, city.lat, city.lng);
    if (km < bestKm) {
      bestKm = km;
      best = city;
    }
  }
  return best;
}
