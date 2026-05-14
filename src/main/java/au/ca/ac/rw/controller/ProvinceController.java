package au.ca.ac.rw.controller;

import au.ca.ac.rw.dto.ProvinceDTO;
import au.ca.ac.rw.entity.Location;
import au.ca.ac.rw.dto.LocationRequest;
import au.ca.ac.rw.entity.Location.LocationType;
import au.ca.ac.rw.repository.LocationRepository;
import au.ca.ac.rw.service.LocationMapperService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/provinces")
public class ProvinceController {
    @Autowired
    private LocationRepository locationRepository;
    @Autowired
    private LocationMapperService mapperService;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<ProvinceDTO>> getAllProvinces() {
        List<Location> provinces = locationRepository.findByTypeWithChildren(LocationType.PROVINCE);
        List<ProvinceDTO> provinceDTOs = provinces.stream().map(mapperService::mapToProvinceDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(provinceDTOs);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ProvinceDTO> createProvince(@RequestBody LocationRequest request) {
        Location location = new Location();
        location.setType(LocationType.PROVINCE);
        location.setName(request.getName());
        location.setCode(request.getCode());
        location.setParent(null); // Provinces have no parent
        Location saved = locationRepository.save(location);
        ProvinceDTO provinceDTO = mapperService.mapToProvinceDTO(saved);
        return ResponseEntity.ok(provinceDTO);
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<ProvinceDTO> getProvinceById(@PathVariable Long id) {
        Location province = locationRepository.findByIdWithChildren(id).orElse(null);
        if (province == null || province.getType() != LocationType.PROVINCE) {
            return ResponseEntity.notFound().build();
        }
        ProvinceDTO provinceDTO = mapperService.mapToProvinceDTO(province);
        return ResponseEntity.ok(provinceDTO);
    }

    @GetMapping("/{id}/with-hierarchy")
    @Transactional(readOnly = true)
    public ResponseEntity<ProvinceDTO> getProvinceWithHierarchy(@PathVariable Long id) {
        Location province = locationRepository.findByIdWithChildren(id).orElse(null);
        if (province == null || province.getType() != LocationType.PROVINCE) {
            return ResponseEntity.notFound().build();
        }
        // Load children hierarchy explicitly
        List<Location> districts = locationRepository.findByParent_Id(id);
        province.setChildren(districts);
        for (Location d : districts) {
            List<Location> sectors = locationRepository.findByParent_Id(d.getId());
            d.setChildren(sectors);
            for (Location s : sectors) {
                List<Location> cells = locationRepository.findByParent_Id(s.getId());
                s.setChildren(cells);
                for (Location c : cells) {
                    List<Location> villages = locationRepository.findByParent_Id(c.getId());
                    c.setChildren(villages);
                }
            }
        }
        ProvinceDTO provinceDTO = mapperService.mapToProvinceDTO(province);
        return ResponseEntity.ok(provinceDTO);
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<ProvinceDTO> updateProvince(@PathVariable Long id,
            @RequestBody LocationRequest locationDetails) {
        Location province = locationRepository.findById(id).orElse(null);
        if (province == null || province.getType() != LocationType.PROVINCE) {
            return ResponseEntity.notFound().build();
        }
        province.setName(locationDetails.getName());
        province.setCode(locationDetails.getCode());
        Location updated = locationRepository.save(province);
        ProvinceDTO provinceDTO = mapperService.mapToProvinceDTO(updated);
        return ResponseEntity.ok(provinceDTO);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> deleteProvince(@PathVariable Long id) {
        Location province = locationRepository.findById(id).orElse(null);
        if (province == null || province.getType() != LocationType.PROVINCE) {
            return ResponseEntity.notFound().build();
        }
        locationRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
