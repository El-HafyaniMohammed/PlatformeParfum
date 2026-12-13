package com.authapp.repository;

import com.authapp.model.SiteAd;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SiteAdRepository extends JpaRepository<SiteAd, Long> {

    List<SiteAd> findByActiveTrueOrderByCreatedAtDesc();

    List<SiteAd> findAllByOrderByCreatedAtDesc();
}
