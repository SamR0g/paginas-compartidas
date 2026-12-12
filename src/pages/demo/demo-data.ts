/** Datos FICTICIOS para el modo espectador. Ninguna persona, reseña ni cifra aquí es real. */
export interface DemoBook { id: string; title: string; author: string; pages: number; tone: string; genre: string }

export const DEMO_BOOKS: DemoBook[] = [
  { id: 'b1', title: 'Cien años de soledad', author: 'Gabriel García Márquez', pages: 471, tone: 'from-[#a3232c] to-[#5c1318]', genre: 'Novela' },
  { id: 'b2', title: 'Pedro Páramo', author: 'Juan Rulfo', pages: 144, tone: 'from-[#6b5a3a] to-[#2d2517]', genre: 'Novela' },
  { id: 'b3', title: 'Rayuela', author: 'Julio Cortázar', pages: 600, tone: 'from-[#24473a] to-[#14291f]', genre: 'Novela' },
  { id: 'b4', title: 'La sombra del viento', author: 'Carlos Ruiz Zafón', pages: 487, tone: 'from-[#33415c] to-[#161d2d]', genre: 'Misterio' },
  { id: 'b5', title: 'El principito', author: 'Antoine de Saint-Exupéry', pages: 96, tone: 'from-[#c98a2b] to-[#7a4e10]', genre: 'Clásico' },
  { id: 'b6', title: 'Frankenstein', author: 'Mary Shelley', pages: 280, tone: 'from-[#4a4a4a] to-[#1c1c1c]', genre: 'Terror' },
  { id: 'b7', title: 'Orgullo y prejuicio', author: 'Jane Austen', pages: 432, tone: 'from-[#9b5f7a] to-[#4d2a3d]', genre: 'Romance' },
  { id: 'b8', title: 'Fahrenheit 451', author: 'Ray Bradbury', pages: 208, tone: 'from-[#d0532a] to-[#6e220c]', genre: 'Ciencia ficción' },
]

export interface DemoMember { name: string }
export const DEMO_MEMBERS = ['Valeria Montes', 'Mateo Rivas', 'Sofía Lara', 'Diego Herrera', 'Camila Ortega', 'Andrés Salgado']

export const DEMO_READING = [
  { book: DEMO_BOOKS[0]!, page: 312 },
  { book: DEMO_BOOKS[3]!, page: 98 },
]

export const DEMO_POSTS = [
  { id: 'p1', author: 'Valeria Montes', when: 'hace 2 h', kind: 'Reseña', book: 'Pedro Páramo', rating: 5, body: 'Se lee en una tarde y se queda contigo semanas. La forma en que Rulfo hace que los muertos hablen es de otro mundo.', likes: 8, comments: 3 },
  { id: 'p2', author: 'Mateo Rivas', when: 'hace 5 h', kind: 'Publicación', book: null, rating: 0, body: 'Llegué a la mitad de Cien años de soledad y ya no sé quién es quién entre tantos José Arcadio. ¿Alguien más hizo su árbol genealógico?', likes: 12, comments: 7 },
  { id: 'p3', author: 'Sofía Lara', when: 'ayer', kind: 'Reseña', book: 'Frankenstein', rating: 4, body: 'Esperaba un monstruo y encontré una tragedia sobre la soledad. Lo mejor es la voz de la criatura.', likes: 5, comments: 2 },
  { id: 'p4', author: 'Diego Herrera', when: 'hace 2 días', kind: 'Publicación', book: null, rating: 0, body: 'Gracias a todos por la reunión de ayer. Salí con tres libros nuevos en la lista y muchas ganas de seguir leyendo.', likes: 15, comments: 4 },
]

export const DEMO_MEETING = { title: 'Reunión de diciembre: Pedro Páramo', when: 'Sáb 20 dic · 6:00 p. m.', place: 'Café Tintero, sala del fondo', going: 9 }
export const DEMO_POLL = { title: '¿Qué leemos en enero?', options: [{ label: 'Rayuela', pct: 42 }, { label: 'La sombra del viento', pct: 35 }, { label: 'Fahrenheit 451', pct: 23 }], closes: 'Cierra el 28 de dic' }
export const DEMO_CHALLENGE = { title: 'Reto de invierno', goal: 3, done: 2, ends: 'Termina el 28 de feb' }
export const DEMO_ANNOUNCEMENT = { title: 'Bienvenidos a Páginas Compartidas', body: 'Aquí compartimos lo que leemos, opinamos sin spoilers y organizamos las reuniones del club.' }
export const DEMO_STATS = [{ label: 'Libros leídos', value: '38' }, { label: 'Páginas', value: '11,420' }, { label: 'Integrantes', value: '24' }]
