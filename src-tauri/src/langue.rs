//! Détection de la langue du système et persistance du choix utilisateur.
//! Le français est activé sur toute locale primaire `fr` (`fr`, `fr-FR`,
//! `fr-CA`, `fr-BE`, `fr_CH`…), l'anglais sur toutes les autres.

use serde::{Deserialize, Serialize};
use std::fs;
use std::io;
use std::path::Path;

const FICHIER_LANGUE: &str = "langue.json";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Langue {
    Fr,
    En,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReglageLangue {
    #[serde(default)]
    pub langue: Option<Langue>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct EtatLangue {
    pub active: Langue,
    pub choix: Option<Langue>,
    pub systeme: String,
}

/// Résout un identifiant de locale BCP 47 ou POSIX vers la langue de
/// l'interface : `fr` pour toute sous-balise primaire `fr`, `en` sinon.
pub fn resoudre_locale(tag: &str) -> Langue {
    let propre = tag.trim().to_ascii_lowercase();
    let primaire = propre
        .split(['-', '_', '.', '@'])
        .next()
        .unwrap_or_default();
    if primaire == "fr" {
        Langue::Fr
    } else {
        Langue::En
    }
}

#[cfg(windows)]
fn langue_windows() -> Option<String> {
    use windows::core::PWSTR;
    use windows::Win32::Globalization::{
        GetUserDefaultLocaleName, GetUserPreferredUILanguages, MUI_LANGUAGE_NAME,
    };

    // 1. Langues préférées de l'interface Windows (liste double-NUL UTF-16).
    unsafe {
        let mut nb_langues = 0u32;
        let mut taille = 0u32;
        if GetUserPreferredUILanguages(MUI_LANGUAGE_NAME, &mut nb_langues, None, &mut taille)
            .is_ok()
            && taille > 0
        {
            let mut buf = vec![0u16; taille as usize];
            if GetUserPreferredUILanguages(
                MUI_LANGUAGE_NAME,
                &mut nb_langues,
                Some(PWSTR(buf.as_mut_ptr())),
                &mut taille,
            )
            .is_ok()
            {
                let fin = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
                let tag = String::from_utf16_lossy(&buf[..fin]);
                let tag = tag.trim();
                if !tag.is_empty() {
                    return Some(tag.to_string());
                }
            }
        }
    }

    // 2. Repli : locale utilisateur par défaut (LOCALE_NAME_MAX_LENGTH = 85).
    unsafe {
        let mut buf = [0u16; 85];
        let n = GetUserDefaultLocaleName(&mut buf);
        if n > 0 {
            let limite = (n as usize).min(buf.len());
            let fin = buf[..limite].iter().position(|&c| c == 0).unwrap_or(limite);
            let tag = String::from_utf16_lossy(&buf[..fin]);
            let tag = tag.trim();
            if !tag.is_empty() {
                return Some(tag.to_string());
            }
        }
    }

    None
}

#[cfg(not(windows))]
fn langue_posix() -> Option<String> {
    for var in ["LC_ALL", "LC_MESSAGES", "LANG"] {
        if let Ok(val) = std::env::var(var) {
            let tag = val.trim();
            if !tag.is_empty() {
                return Some(tag.to_string());
            }
        }
    }
    None
}

/// Détecte la locale système (surchargeable via `STREAMPOD_LOCALE` pour les
/// tests). Repli final sur `"en-US"`.
pub fn langue_systeme() -> String {
    if let Ok(val) = std::env::var("STREAMPOD_LOCALE") {
        let tag = val.trim();
        if !tag.is_empty() {
            return tag.to_string();
        }
    }
    #[cfg(windows)]
    if let Some(tag) = langue_windows() {
        return tag;
    }
    #[cfg(not(windows))]
    if let Some(tag) = langue_posix() {
        return tag;
    }
    "en-US".to_string()
}

/// Lit le réglage enregistré, ou retourne la valeur par défaut (détection
/// automatique) si le fichier est absent ou illisible.
pub fn lire_reglage(dossier: &Path) -> ReglageLangue {
    fs::read_to_string(dossier.join(FICHIER_LANGUE))
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

pub fn ecrire_reglage(dossier: &Path, reglage: &ReglageLangue) -> Result<(), String> {
    let err = |e: io::Error| format!("Impossible d'enregistrer le réglage de langue : {e}");
    fs::create_dir_all(dossier).map_err(err)?;
    let json = serde_json::to_string_pretty(reglage).map_err(|e| e.to_string())?;
    fs::write(dossier.join(FICHIER_LANGUE), json).map_err(err)
}

/// Calcule l'état complet de la langue à partir du dossier de données et de
/// la locale système détectée.
pub fn etat_depuis(dossier: &Path, locale_systeme: &str) -> EtatLangue {
    let reglage = lire_reglage(dossier);
    let active = reglage
        .langue
        .unwrap_or_else(|| resoudre_locale(locale_systeme));
    EtatLangue {
        active,
        choix: reglage.langue,
        systeme: locale_systeme.to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolution_des_locales() {
        for tag in ["fr-FR", "fr", "fr-CA", "fr-BE", "fr_CH", " FR-fr "] {
            assert_eq!(resoudre_locale(tag), Langue::Fr, "tag={tag}");
        }
        for tag in ["en-US", "en-GB", "de-DE", "es-ES", "ja-JP", ""] {
            assert_eq!(resoudre_locale(tag), Langue::En, "tag={tag}");
        }
    }

    #[test]
    fn etat_sans_fichier_suit_la_locale_systeme() {
        let dir = tempfile::tempdir().unwrap();
        let dossier = dir.path().join("com.streampod.app");

        let fr = etat_depuis(&dossier, "fr-FR");
        assert_eq!(
            fr,
            EtatLangue {
                active: Langue::Fr,
                choix: None,
                systeme: "fr-FR".to_string(),
            }
        );

        let en = etat_depuis(&dossier, "en-US");
        assert_eq!(
            en,
            EtatLangue {
                active: Langue::En,
                choix: None,
                systeme: "en-US".to_string(),
            }
        );

        let de = etat_depuis(&dossier, "de-DE");
        assert_eq!(
            de,
            EtatLangue {
                active: Langue::En,
                choix: None,
                systeme: "de-DE".to_string(),
            }
        );
    }

    #[test]
    fn persistance_du_choix_et_repli_sur_fichier_corrompu() {
        let dir = tempfile::tempdir().unwrap();
        let dossier = dir.path().join("com.streampod.app");

        // Choix anglais conservé même sur un système français.
        ecrire_reglage(
            &dossier,
            &ReglageLangue {
                langue: Some(Langue::En),
            },
        )
        .unwrap();
        let etat = etat_depuis(&dossier, "fr-FR");
        assert_eq!(etat.active, Langue::En);
        assert_eq!(etat.choix, Some(Langue::En));
        assert_eq!(etat.systeme, "fr-FR");

        // Choix français conservé même sur un système anglais ou allemand.
        ecrire_reglage(
            &dossier,
            &ReglageLangue {
                langue: Some(Langue::Fr),
            },
        )
        .unwrap();
        assert_eq!(etat_depuis(&dossier, "en-US").active, Langue::Fr);
        assert_eq!(etat_depuis(&dossier, "de-DE").active, Langue::Fr);
        assert_eq!(etat_depuis(&dossier, "de-DE").choix, Some(Langue::Fr));

        // Retour au mode automatique (`None`).
        ecrire_reglage(&dossier, &ReglageLangue { langue: None }).unwrap();
        let auto_fr = etat_depuis(&dossier, "fr-CA");
        assert_eq!(auto_fr.active, Langue::Fr);
        assert_eq!(auto_fr.choix, None);
        let auto_en = etat_depuis(&dossier, "de-DE");
        assert_eq!(auto_en.active, Langue::En);
        assert_eq!(auto_en.choix, None);

        // Fichier corrompu : repli propre sur la locale système.
        fs::write(dossier.join(FICHIER_LANGUE), "{pas du json").unwrap();
        let repli_fr = etat_depuis(&dossier, "fr-FR");
        assert_eq!(repli_fr.active, Langue::Fr);
        assert_eq!(repli_fr.choix, None);
        let repli_en = etat_depuis(&dossier, "es-ES");
        assert_eq!(repli_en.active, Langue::En);
        assert_eq!(repli_en.choix, None);
    }

    #[test]
    fn variable_d_environnement_surcharge_la_locale_systeme() {
        std::env::set_var("STREAMPOD_LOCALE", "  fr-CA  ");
        assert_eq!(langue_systeme(), "fr-CA");
        std::env::remove_var("STREAMPOD_LOCALE");
        assert!(!langue_systeme().is_empty());
    }
}
