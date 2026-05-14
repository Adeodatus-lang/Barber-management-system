// src/components/LocationPicker.jsx
import React, { useState, useEffect } from 'react';
import api from '../services/api';

const LocationPicker = ({ onLocationSelect, selectedVillageId = null, label = "Select Location" }) => {
    const [provinces, setProvinces] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [sectors, setSectors] = useState([]);
    const [cells, setCells] = useState([]);
    const [villages, setVillages] = useState([]);

    const [selectedProvince, setSelectedProvince] = useState(null);
    const [selectedDistrict, setSelectedDistrict] = useState(null);
    const [selectedSector, setSelectedSector] = useState(null);
    const [selectedCell, setSelectedCell] = useState(null);
    const [selectedVillage, setSelectedVillage] = useState(null);

    const [loading, setLoading] = useState({
        provinces: false,
        districts: false,
        sectors: false,
        cells: false,
        villages: false,
    });

    const [errors, setErrors] = useState({});

    // Fetch provinces on mount
    useEffect(() => {
        fetchProvinces();
    }, []);

    // Fetch districts when province is selected
    useEffect(() => {
        if (selectedProvince) {
            fetchDistricts(selectedProvince);
        } else {
            setDistricts([]);
            setSectors([]);
            setCells([]);
            setVillages([]);
            setSelectedDistrict(null);
            setSelectedSector(null);
            setSelectedCell(null);
            setSelectedVillage(null);
        }
    }, [selectedProvince]);

    // Fetch sectors when district is selected
    useEffect(() => {
        if (selectedDistrict) {
            fetchSectors(selectedDistrict);
        } else {
            setSectors([]);
            setCells([]);
            setVillages([]);
            setSelectedSector(null);
            setSelectedCell(null);
            setSelectedVillage(null);
        }
    }, [selectedDistrict]);

    // Fetch cells when sector is selected
    useEffect(() => {
        if (selectedSector) {
            fetchCells(selectedSector);
        } else {
            setCells([]);
            setVillages([]);
            setSelectedCell(null);
            setSelectedVillage(null);
        }
    }, [selectedSector]);

    // Fetch villages when cell is selected
    useEffect(() => {
        if (selectedCell) {
            fetchVillages(selectedCell);
        } else {
            setVillages([]);
            setSelectedVillage(null);
        }
    }, [selectedCell]);

    // Notify parent when village is selected
    useEffect(() => {
        if (selectedVillage && onLocationSelect) {
            onLocationSelect(selectedVillage);
        }
    }, [selectedVillage, onLocationSelect]);

    const fetchProvinces = async () => {
        setLoading(prev => ({ ...prev, provinces: true }));
        setErrors(prev => ({ ...prev, provinces: null }));
        try {
            const response = await api.get('/locations?childType=PROVINCE');
            setProvinces(response.data || []);
        } catch (error) {
            console.error('Error fetching provinces:', error);
            setErrors(prev => ({ ...prev, provinces: 'Failed to load provinces' }));
        } finally {
            setLoading(prev => ({ ...prev, provinces: false }));
        }
    };

    const fetchDistricts = async (provinceId) => {
        setLoading(prev => ({ ...prev, districts: true }));
        setErrors(prev => ({ ...prev, districts: null }));
        try {
            const response = await api.get(`/locations?parentId=${provinceId}&childType=DISTRICT`);
            setDistricts(response.data || []);
        } catch (error) {
            console.error('Error fetching districts:', error);
            setErrors(prev => ({ ...prev, districts: 'Failed to load districts' }));
        } finally {
            setLoading(prev => ({ ...prev, districts: false }));
        }
    };

    const fetchSectors = async (districtId) => {
        setLoading(prev => ({ ...prev, sectors: true }));
        setErrors(prev => ({ ...prev, sectors: null }));
        try {
            const response = await api.get(`/locations?parentId=${districtId}&childType=SECTOR`);
            setSectors(response.data || []);
        } catch (error) {
            console.error('Error fetching sectors:', error);
            setErrors(prev => ({ ...prev, sectors: 'Failed to load sectors' }));
        } finally {
            setLoading(prev => ({ ...prev, sectors: false }));
        }
    };

    const fetchCells = async (sectorId) => {
        setLoading(prev => ({ ...prev, cells: true }));
        setErrors(prev => ({ ...prev, cells: null }));
        try {
            const response = await api.get(`/locations?parentId=${sectorId}&childType=CELL`);
            setCells(response.data || []);
        } catch (error) {
            console.error('Error fetching cells:', error);
            setErrors(prev => ({ ...prev, cells: 'Failed to load cells' }));
        } finally {
            setLoading(prev => ({ ...prev, cells: false }));
        }
    };

    const fetchVillages = async (cellId) => {
        setLoading(prev => ({ ...prev, villages: true }));
        setErrors(prev => ({ ...prev, villages: null }));
        try {
            const response = await api.get(`/locations?parentId=${cellId}&childType=VILLAGE`);
            setVillages(response.data || []);
        } catch (error) {
            console.error('Error fetching villages:', error);
            setErrors(prev => ({ ...prev, villages: 'Failed to load villages' }));
        } finally {
            setLoading(prev => ({ ...prev, villages: false }));
        }
    };

    const handleProvinceChange = (e) => {
        const provinceId = e.target.value ? parseInt(e.target.value) : null;
        setSelectedProvince(provinceId);
    };

    const handleDistrictChange = (e) => {
        const districtId = e.target.value ? parseInt(e.target.value) : null;
        setSelectedDistrict(districtId);
    };

    const handleSectorChange = (e) => {
        const sectorId = e.target.value ? parseInt(e.target.value) : null;
        setSelectedSector(sectorId);
    };

    const handleCellChange = (e) => {
        const cellId = e.target.value ? parseInt(e.target.value) : null;
        setSelectedCell(cellId);
    };

    const handleVillageChange = (e) => {
        const villageId = e.target.value ? parseInt(e.target.value) : null;
        setSelectedVillage(villageId);
    };

    return (
        <div style={styles.container}>
            {label && <label style={styles.label}>{label}</label>}
            
            <div style={styles.selectGrid}>
                {/* Province Select */}
                <div style={styles.selectGroup}>
                    <label style={styles.selectLabel}>
                        Province {selectedProvince && '✓'}
                    </label>
                    <select
                        value={selectedProvince || ''}
                        onChange={handleProvinceChange}
                        style={styles.select}
                        disabled={loading.provinces}
                    >
                        <option value="">Select Province</option>
                        {provinces.map((province) => (
                            <option key={province.id} value={province.id}>
                                {province.name}
                            </option>
                        ))}
                    </select>
                    {loading.provinces && <div style={styles.loader}>Loading...</div>}
                    {errors.provinces && <div style={styles.error}>{errors.provinces}</div>}
                </div>

                {/* District Select */}
                <div style={styles.selectGroup}>
                    <label style={styles.selectLabel}>
                        District {selectedDistrict && '✓'}
                    </label>
                    <select
                        value={selectedDistrict || ''}
                        onChange={handleDistrictChange}
                        style={{
                            ...styles.select,
                            opacity: selectedProvince ? 1 : 0.5,
                            cursor: selectedProvince ? 'pointer' : 'not-allowed',
                        }}
                        disabled={!selectedProvince || loading.districts}
                    >
                        <option value="">
                            {selectedProvince ? 'Select District' : 'Select Province first'}
                        </option>
                        {districts.map((district) => (
                            <option key={district.id} value={district.id}>
                                {district.name}
                            </option>
                        ))}
                    </select>
                    {loading.districts && <div style={styles.loader}>Loading...</div>}
                    {errors.districts && <div style={styles.error}>{errors.districts}</div>}
                </div>

                {/* Sector Select */}
                <div style={styles.selectGroup}>
                    <label style={styles.selectLabel}>
                        Sector {selectedSector && '✓'}
                    </label>
                    <select
                        value={selectedSector || ''}
                        onChange={handleSectorChange}
                        style={{
                            ...styles.select,
                            opacity: selectedDistrict ? 1 : 0.5,
                            cursor: selectedDistrict ? 'pointer' : 'not-allowed',
                        }}
                        disabled={!selectedDistrict || loading.sectors}
                    >
                        <option value="">
                            {selectedDistrict ? 'Select Sector' : 'Select District first'}
                        </option>
                        {sectors.map((sector) => (
                            <option key={sector.id} value={sector.id}>
                                {sector.name}
                            </option>
                        ))}
                    </select>
                    {loading.sectors && <div style={styles.loader}>Loading...</div>}
                    {errors.sectors && <div style={styles.error}>{errors.sectors}</div>}
                </div>

                {/* Cell Select */}
                <div style={styles.selectGroup}>
                    <label style={styles.selectLabel}>
                        Cell {selectedCell && '✓'}
                    </label>
                    <select
                        value={selectedCell || ''}
                        onChange={handleCellChange}
                        style={{
                            ...styles.select,
                            opacity: selectedSector ? 1 : 0.5,
                            cursor: selectedSector ? 'pointer' : 'not-allowed',
                        }}
                        disabled={!selectedSector || loading.cells}
                    >
                        <option value="">
                            {selectedSector ? 'Select Cell' : 'Select Sector first'}
                        </option>
                        {cells.map((cell) => (
                            <option key={cell.id} value={cell.id}>
                                {cell.name}
                            </option>
                        ))}
                    </select>
                    {loading.cells && <div style={styles.loader}>Loading...</div>}
                    {errors.cells && <div style={styles.error}>{errors.cells}</div>}
                </div>

                {/* Village Select */}
                <div style={styles.selectGroup}>
                    <label style={styles.selectLabel}>
                        Village {selectedVillage && '✓'}
                    </label>
                    <select
                        value={selectedVillage || ''}
                        onChange={handleVillageChange}
                        style={{
                            ...styles.select,
                            opacity: selectedCell ? 1 : 0.5,
                            cursor: selectedCell ? 'pointer' : 'not-allowed',
                        }}
                        disabled={!selectedCell || loading.villages}
                    >
                        <option value="">
                            {selectedCell ? 'Select Village' : 'Select Cell first'}
                        </option>
                        {villages.map((village) => (
                            <option key={village.id} value={village.id}>
                                {village.name}
                            </option>
                        ))}
                    </select>
                    {loading.villages && <div style={styles.loader}>Loading...</div>}
                    {errors.villages && <div style={styles.error}>{errors.villages}</div>}
                </div>
            </div>

            {/* Selected Location Display */}
            {selectedVillage && (
                <div style={styles.selectedLocation}>
                    <span style={styles.selectedIcon}>📍</span>
                    <span style={styles.selectedText}>
                        Selected: {villages.find(v => v.id === selectedVillage)?.name || 'Village'}
                    </span>
                </div>
            )}
        </div>
    );
};

// --- STYLES ---
const styles = {
    container: {
        width: '100%',
        marginBottom: '24px',
    },
    label: {
        display: 'block',
        fontSize: '16px',
        fontWeight: '600',
        color: '#ffffff',
        marginBottom: '12px',
    },
    selectGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '16px',
        marginBottom: '12px',
    },
    selectGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
    },
    selectLabel: {
        fontSize: '13px',
        fontWeight: '600',
        color: '#a3a3a3',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
    },
    select: {
        padding: '12px 16px',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        color: '#ffffff',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '10px',
        fontSize: '15px',
        outline: 'none',
        transition: 'all 0.3s',
        cursor: 'pointer',
        fontFamily: 'inherit',
    },
    loader: {
        fontSize: '12px',
        color: '#888',
        fontStyle: 'italic',
        marginTop: '4px',
    },
    error: {
        fontSize: '12px',
        color: '#ef4444',
        marginTop: '4px',
    },
    selectedLocation: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '12px 16px',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        border: '1px solid rgba(16, 185, 129, 0.2)',
        borderRadius: '10px',
        marginTop: '12px',
    },
    selectedIcon: {
        fontSize: '18px',
    },
    selectedText: {
        fontSize: '14px',
        color: '#10b981',
        fontWeight: '600',
    },
};

export default LocationPicker;

