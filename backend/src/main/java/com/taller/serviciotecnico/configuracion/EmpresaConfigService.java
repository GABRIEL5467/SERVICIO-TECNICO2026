package com.taller.serviciotecnico.configuracion;

import org.springframework.stereotype.Service;

@Service
public class EmpresaConfigService {
    private final EmpresaConfigRepository repo;

    public EmpresaConfigService(EmpresaConfigRepository repo) {
        this.repo = repo;
    }

    public EmpresaConfig get() {
        return repo.findById(1L).orElseGet(() -> {
            EmpresaConfig c = new EmpresaConfig();
            c.setId(1L);
            return repo.save(c);
        });
    }

    public EmpresaConfig save(EmpresaConfig c) {
        c.setId(1L);
        return repo.save(c);
    }
}
