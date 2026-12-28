---
id: phenognet
title: PhenoGnet — Knowledge-informed graph representation learning
published: true
status: active
themes:
- knowledge-informed-ai
- inference-under-incomplete-information
order: 10
image:
  src: ../../assets/projects/phenognet.png
  alt: Two graph neural networks encode a gene interaction network and a phenotype ontology; their representations are aligned
    in a shared latent space for disease similarity and candidate gene–disease association analysis.
  caption: Conceptual overview. Separate graph encoders and a shared projection with contrastive learning align genes and
    phenotype terms; disease representations are constructed from the learned embeddings.
links:
- label: Source code and research resources
  url: https://github.com/masino-lab/PhenoGnet
---

Scientific knowledge is frequently distributed across multiple networks and ontologies, each capturing complementary relationships among entities of interest. PhenoGnet investigates how these distinct knowledge structures can be integrated through graph representation learning.

We developed a multi-view graph contrastive learning framework that jointly models gene functional interaction networks and the Human Phenotype Ontology. Graph neural networks learn representations from their respective knowledge structures, while a cross-view contrastive learning objective aligns associated genes and phenotypes within a shared latent space.

Our evaluation demonstrates that the resulting representations capture disease relationships beyond direct overlap in associated genes or phenotypes. These findings motivate applications in disease similarity estimation, gene–disease association discovery, and rare disease research.

More broadly, this research investigates how complementary graph structures and semantic information can inform shared computational representations.