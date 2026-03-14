const { useState, useEffect } = React;

const App = () => {
    const [pokemons, setPokemons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({ name: '', type: '', imageUrl: '' });

    // Fetch inicial o cargar de localStorage
    useEffect(() => {
        const loadPokemons = async () => {
            try {
                // Revisar LocalStorage primero para persistencia del CRUD
                const localData = localStorage.getItem('pokeCrudData');
                if (localData) {
                    setPokemons(JSON.parse(localData));
                    setTimeout(() => setLoading(false), 800); // Simulamos tiempo de carga por estética
                    return;
                }

                // Si no hay datos, traer 12 pokemons de la PokéAPI iniciales
                const res = await fetch('https://pokeapi.co/api/v2/pokemon?limit=12');
                const data = await res.json();
                
                const detailedPokemons = await Promise.all(
                    data.results.map(async (p) => {
                        const detailRes = await fetch(p.url);
                        const detailData = await detailRes.json();
                        return {
                            id: detailData.id,
                            name: detailData.name,
                            type: detailData.types.map(t => t.type.name).join(', '),
                            // Obtener un sprite de alta resolución
                            imageUrl: detailData.sprites.other['official-artwork'].front_default || detailData.sprites.front_default
                        };
                    })
                );
                
                setPokemons(detailedPokemons);
                localStorage.setItem('pokeCrudData', JSON.stringify(detailedPokemons));
                setLoading(false);
            } catch (error) {
                console.error("Error al cargar los Pokémon:", error);
                setLoading(false);
            }
        };
        
        loadPokemons();
    }, []);

    // Guardar en el Local Storage siempre que haya cambios (C,U,D)
    useEffect(() => {
        if (!loading) {
            localStorage.setItem('pokeCrudData', JSON.stringify(pokemons));
        }
    }, [pokemons, loading]);

    // Manejar el Modal
    const handleOpenModal = (pokemon = null) => {
        if (pokemon) {
            setFormData({ name: pokemon.name, type: pokemon.type, imageUrl: pokemon.imageUrl });
            setEditingId(pokemon.id);
        } else {
            setFormData({ name: '', type: '', imageUrl: '' });
            setEditingId(null);
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setFormData({ name: '', type: '', imageUrl: '' });
        setEditingId(null);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Crear (C) o Actualizar (U)
    const handleSubmit = (e) => {
        e.preventDefault();
        
        if (editingId) {
            // Actualizar existente
            setPokemons(prev => prev.map(p => 
                p.id === editingId ? { ...p, ...formData } : p
            ));
        } else {
            // Crear uno nuevo
            const newPokemon = {
                id: Date.now(), // ID único
                name: formData.name.toLowerCase(),
                type: formData.type.toLowerCase(),
                imageUrl: formData.imageUrl || 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/0.png'
            };
            setPokemons(prev => [newPokemon, ...prev]);
        }
        
        handleCloseModal();
    };

    // Eliminar (D)
    const handleDelete = (id) => {
        if (window.confirm('¿Estás seguro de que deseas liberar a este Pokémon?')) {
            setPokemons(prev => prev.filter(p => p.id !== id));
        }
    };

    return (
        <div className="container">
            <header>
                <div className="logo-container">
                    <i className="fa-solid fa-compact-disc fa-spin" style={{ animationDuration: '4s' }}></i>
                    <h1>PokéCRUD Pro</h1>
                </div>
                <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <i className="fa-solid fa-plus"></i> Añadir Pokémon
                </button>
            </header>

            {loading ? (
                <div className="loading">
                    <i className="fa-solid fa-circle-notch pokeball-spinner"></i>
                    <p>Sincronizando Pokédex...</p>
                </div>
            ) : (
                <div className="grid">
                    {pokemons.map(pokemon => (
                        <div className="card" key={pokemon.id}>
                            <span className="card-id">#{pokemon.id.toString().slice(-3).padStart(3, '0')}</span>
                            
                            <div className="card-image-container">
                                <img 
                                    src={pokemon.imageUrl} 
                                    alt={pokemon.name} 
                                    className="card-image"
                                    onError={(e) => {e.target.src = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/0.png'}}
                                />
                            </div>
                            
                            <h3 className="card-title">{pokemon.name}</h3>
                            <span className="card-type">{pokemon.type}</span>
                            
                            <div className="card-actions">
                                <button className="btn btn-edit" onClick={() => handleOpenModal(pokemon)}>
                                    <i className="fa-solid fa-pen"></i> Editar
                                </button>
                                <button className="btn btn-danger" onClick={() => handleDelete(pokemon.id)}>
                                    <i className="fa-solid fa-trash"></i> Eliminar
                                </button>
                            </div>
                        </div>
                    ))}
                    
                    {pokemons.length === 0 && (
                        <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
                            <i className="fa-solid fa-ghost" style={{ fontSize: '4rem', marginBottom: '1.5rem', opacity: '0.5' }}></i>
                            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-main)' }}>No hay Pokémon en la base de datos</h2>
                            <p>¡Añade uno nuevo para empezar a llenar tu Pokédex!</p>
                        </div>
                    )}
                </div>
            )}

            {isModalOpen && (
                <div className="modal-overlay" onClick={(e) => {if(e.target.className === 'modal-overlay') handleCloseModal()}}>
                    <div className="modal">
                        <div className="modal-header">
                            <h2>{editingId ? 'Editar Pokémon' : 'Nuevo Pokémon'}</h2>
                            <button className="close-btn" onClick={handleCloseModal}>
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                        
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label htmlFor="name">Nombre</label>
                                <input 
                                    type="text" 
                                    id="name" 
                                    name="name" 
                                    className="form-control" 
                                    value={formData.name} 
                                    onChange={handleInputChange} 
                                    required 
                                    placeholder="Ej. Pikachu"
                                    autoComplete="off"
                                />
                            </div>
                            
                            <div className="form-group">
                                <label htmlFor="type">Tipo(s)</label>
                                <input 
                                    type="text" 
                                    id="type" 
                                    name="type" 
                                    className="form-control" 
                                    value={formData.type} 
                                    onChange={handleInputChange} 
                                    required 
                                    placeholder="Ej. electric, normal"
                                    autoComplete="off"
                                />
                            </div>
                            
                            <div className="form-group">
                                <label htmlFor="imageUrl">URL de la Imagen (opcional)</label>
                                <input 
                                    type="url" 
                                    id="imageUrl" 
                                    name="imageUrl" 
                                    className="form-control" 
                                    value={formData.imageUrl} 
                                    onChange={handleInputChange} 
                                    placeholder="https://..."
                                    autoComplete="off"
                                />
                            </div>
                            
                            <div className="modal-actions">
                                <button type="button" className="btn btn-danger form-btn" onClick={handleCloseModal}>
                                    Cancelar
                                </button>
                                <button type="submit" className="btn btn-primary form-btn">
                                    {editingId ? 'Guardar Cambios' : 'Crear Pokémon'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
