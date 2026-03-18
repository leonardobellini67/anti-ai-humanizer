-- Seed: Anti-AI detection rules (25 rules across 6 categories)

INSERT INTO rules (id, category, name, description, example_bad, example_good, severity, radar_axis, sort_order) VALUES

-- Category: vocab (8 rules) → axis: stereotyped_phrases
(
  'vocab_panorama',
  'vocab',
  'Nel panorama [qualsiasi cosa]',
  'Apertura che segnala immediatamente scrittura AI',
  'Nel panorama digitale odierno',
  'Da quando LinkedIn ha cambiato l''algoritmo a marzo 2024',
  'critical',
  'stereotyped_phrases',
  1
),
(
  'vocab_sfruttare',
  'vocab',
  'Sfruttare/Massimizzare/Ottimizzare',
  'Verbi generici senza contesto specifico',
  'Sfruttare le opportunità del mercato',
  'Abbiamo tagliato i costi del 18% con HubSpot',
  'warning',
  'stereotyped_phrases',
  2
),
(
  'vocab_fondamentale',
  'vocab',
  'Fondamentale/Essenziale/Cruciale',
  'Aggettivi assoluti senza spiegazione del perché',
  'È fondamentale investire nella formazione',
  'Senza formazione su Salesforce, il team perdeva 3h/settimana',
  'warning',
  'stereotyped_phrases',
  3
),
(
  'vocab_frontiere',
  'vocab',
  'Esplorare nuove frontiere',
  'Metafora generica tipica AI',
  'Esplorare nuove frontiere dell''innovazione',
  'Stiamo testando GPT-4 per le risposte automatiche al cliente',
  'critical',
  'stereotyped_phrases',
  4
),
(
  'vocab_mondo_evoluzione',
  'vocab',
  'In un mondo in continua evoluzione',
  'Frase fatta senza contenuto informativo',
  'In un mondo in continua evoluzione',
  'Nel Q1 2024, il 47% delle aziende SaaS ha rivisto i prezzi',
  'critical',
  'stereotyped_phrases',
  5
),
(
  'vocab_innovativo',
  'vocab',
  'Innovativo/Rivoluzionario/Disruptive',
  'Superlativo senza prove concrete',
  'Un approccio innovativo alla vendita',
  'Con il cold outreach via Loom abbiamo alzato il tasso di risposta dal 2% al 11%',
  'warning',
  'stereotyped_phrases',
  6
),
(
  'vocab_implementare',
  'vocab',
  'Potenziare/Implementare/Integrare',
  'Verbi tecnici generici senza specifiche',
  'Implementare strategie di crescita',
  'Abbiamo collegato Stripe a Notion per tracciare i pagamenti automaticamente',
  'warning',
  'stereotyped_phrases',
  7
),
(
  'vocab_filler',
  'vocab',
  'Filler: È importante sottolineare / Vale la pena notare / Nel contesto attuale',
  'Frasi vuote che non aggiungono contenuto',
  'È importante sottolineare che la digital transformation...',
  'Il 62% dei nostri clienti enterprise ha migrato al cloud entro 6 mesi',
  'critical',
  'stereotyped_phrases',
  8
),

-- Category: struct (5 rules) → axis: artificial_structure
(
  'struct_liste_simmetriche',
  'struct',
  'Liste simmetriche (5+ punti di lunghezza simile)',
  'Pattern strutturale tipico dei testi generati',
  '• Aumenta la produttività' || E'\n' || '• Migliora la comunicazione' || E'\n' || '• Ottimizza i processi' || E'\n' || '• Rafforza il team' || E'\n' || '• Potenzia i risultati',
  'Cosa ha funzionato:' || E'\n' || '• Riunioni da 15 min (non 60)' || E'\n' || '• Una sola priorità a settimana per persona' || E'\n' || '• Niente Slack dopo le 18',
  'warning',
  'artificial_structure',
  9
),
(
  'struct_voce_passiva',
  'struct',
  'Voce passiva sistematica',
  'I testi AI preferiscono la voce passiva',
  'Sono state implementate nuove strategie',
  'Ho cambiato tre cose nel processo di onboarding',
  'warning',
  'artificial_structure',
  10
),
(
  'struct_hook_banale',
  'struct',
  'Hook con domanda retorica generica',
  'Apertura che segnala immediatamente scrittura AI',
  'Ti sei mai chiesto come migliorare la tua produttività?',
  'Lunedì scorso ho perso un cliente da 40K per un''email scritta male.',
  'critical',
  'artificial_structure',
  11
),
(
  'struct_ripetizione_circolare',
  'struct',
  'Apertura e chiusura ripetono lo stesso concetto',
  'Struttura circolare tipica AI',
  'L''innovazione è fondamentale... In conclusione, l''innovazione resta fondamentale',
  'Inizia con il problema, chiudi con il risultato specifico',
  'warning',
  'artificial_structure',
  12
),
(
  'struct_cta_multiple',
  'struct',
  'Più di una CTA per post',
  'I post AI tendono ad accumulare CTA',
  'Commenta qui sotto, segui per altri contenuti, condividi se sei d''accordo!',
  'Se hai avuto la stessa esperienza, raccontamela nei commenti.',
  'critical',
  'artificial_structure',
  13
),

-- Category: tone (5 rules) → axis: generic_tone
(
  'tone_no_prima_persona',
  'tone',
  'Assenza di prima persona',
  'I testi AI evitano l''io narrante',
  'La leadership richiede competenze specifiche',
  'Ho capito cosa significa leadership il giorno in cui ho dovuto licenziare qualcuno',
  'warning',
  'generic_tone',
  14
),
(
  'tone_brochure',
  'tone',
  'Tono da brochure aziendale',
  'Densità di aggettivi generici tipica delle brochure',
  'Un''eccellente opportunità con risultati significativi',
  'Un esperimento che ha portato +23% di conversioni in 2 mesi',
  'warning',
  'generic_tone',
  15
),
(
  'tone_no_voce',
  'tone',
  'Nessuna voce personale o espressioni colloquiali',
  'Manca il tono conversazionale naturale',
  'È necessario considerare le diverse opzioni disponibili',
  'Guarda, ho provato tre tool diversi prima di trovare quello giusto',
  'warning',
  'generic_tone',
  16
),
(
  'tone_best_practice',
  'tone',
  'Cita ''best practice'' invece dell''esperienza personale',
  'Riferimenti generici invece di esperienze dirette',
  'Secondo le best practice del settore...',
  'Dopo 6 mesi di test A/B sulla landing page...',
  'critical',
  'generic_tone',
  17
),
(
  'tone_motivazionale',
  'tone',
  'Chiusura motivazionale generica',
  'Finale motivazionale senza sostanza',
  'Il successo è alla portata di tutti, non arrenderti!',
  'Se vuoi provare lo stesso approccio, parti dal punto 2.',
  'warning',
  'generic_tone',
  18
),

-- Category: spec (4 rules) → axis: abstractness
(
  'spec_no_numeri',
  'spec',
  'Nessun numero o dato nel testo',
  'Testo completamente privo di dati concreti',
  'I risultati sono stati molto positivi',
  'Conversioni +34%, tempo medio di risposta da 48h a 6h',
  'critical',
  'abstractness',
  19
),
(
  'spec_claim_vago',
  'spec',
  'Affermazioni vaghe senza dati concreti',
  'Claim generici che ''potrebbero essere di chiunque''',
  'Diverse aziende hanno ottenuto risultati',
  '12 aziende SaaS tra 1M-5M ARR hanno testato il framework',
  'warning',
  'abstractness',
  20
),
(
  'spec_no_timeline',
  'spec',
  'Nessun riferimento temporale specifico',
  'Mancano date, periodi, riferimenti temporali',
  'Negli ultimi tempi ho notato un cambiamento',
  'Da gennaio 2024 a marzo, il churn è sceso dal 4.2% al 1.8%',
  'warning',
  'abstractness',
  21
),
(
  'spec_generico',
  'spec',
  'Contenuto che potrebbe essere di chiunque',
  'Nessun nome proprio, tool, azienda, brand',
  'Le aziende devono adattarsi al cambiamento',
  'Quando Shopify ha tagliato il 20% del team a maggio 2023...',
  'critical',
  'abstractness',
  22
),

-- Category: cta (2 rules) → axis: standard_cta
(
  'cta_generica',
  'cta',
  'CTA generica',
  'Chiusura con formula standard',
  'Cosa ne pensi? Commenta qui sotto!',
  'Hai mai provato a fare cold outreach solo via voce? Raccontami com''è andata.',
  'warning',
  'standard_cta',
  23
),
(
  'cta_chiusura_ripetuta',
  'cta',
  'Chiusura che riformula l''apertura',
  'La chiusura ripete il concetto di apertura',
  'Come dicevo all''inizio, l''innovazione è la chiave',
  'Il dato che mi ha sorpreso di più: il 67% ha risposto entro 2 ore',
  'warning',
  'standard_cta',
  24
),

-- Category: redund (1 rule) → axis: redundancy
(
  'redund_paragrafo_circolare',
  'redund',
  'Paragrafo apre e chiude con lo stesso concetto',
  'Ridondanza intra-paragrafo',
  'La comunicazione è essenziale. [...] In sintesi, comunicare bene è essenziale.',
  'Apri con l''osservazione, chiudi con il risultato o la domanda',
  'warning',
  'redundancy',
  25
);
