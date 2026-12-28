---
id: biomosaic
title: BioMOSAIC — Extensible scientific knowledge graph construction
published: true
status: active
themes:
- knowledge-informed-ai
order: 20
image:
  src: ../../assets/projects/biomosaic.png
  alt: A workflow connects data sources, configurable knowledge-source selection, modular processing and validation, and a
    tailored knowledge graph.
  caption: Conceptual overview of the modular pipeline. Data sources and entity types can be selected and extended; independent
    processing and graph-building modules enable reproducible, tailored knowledge graph builds.
---

Knowledge graphs provide a computational foundation for integrating heterogeneous scientific information and supporting knowledge-informed AI. However, their usefulness depends on the ability to maintain, extend, and reproducibly construct them as underlying knowledge and data resources evolve.

BioMOSAIC addresses these challenges through a modular knowledge graph construction framework. Independent data processing and graph construction components enable researchers to select knowledge sources, incorporate new entity and relationship types, and construct graphs tailored to specific scientific objectives.

Using biomedical knowledge as an initial application, we developed a Python and Snakemake pipeline to produce an extensible biomedical knowledge graph for rare disease research. We demonstrated its extensibility by incorporating genetic variant and proteint domain information.

The broader objective is to develop maintainable and extensible scientific knowledge infrastructure that supports AI research across diverse applications.
