---
id: shared-phenotype-discovery
title: Automated shared phenotype discovery
published: true
status: completed
themes:
- inference-under-incomplete-information
- knowledge-informed-ai
order: 30
image:
  src: ../../assets/projects/shared-phenotype-discovery.png
  alt: Several heterogeneous phenotype profiles with observed, possible and missing information feed an iterative semantic
    search, which produces a representative set of shared phenotype terms.
  caption: Conceptual overview of unsupervised shared phenotype discovery using ontology-term embeddings and a genetic search
    algorithm. The genetic search symbol represents optimization, not genomic input.
---

Scientific discovery often requires identifying underlying common characteristics among observations that are incomplete, imprecise, or described using inconsistent terminology.

In this research, we investigate computational methods for discovering a representative phenotype shared by a cohort of undiagnosed individuals. Our approach integrates semantic representations of phenotype ontology terms with a genetic search algorithm that identifies a set of terms that best characterizes the cohort.

We evaluated the framework using a large library of simulated patients with varying degrees of phenotypic variability, annotation imprecision, and noise.

This work is motivated by the discovery of previously unrecognized gene–phenotype associations in rare genetic disorders and contributes more broadly to methods for identifying latent shared characteristics from heterogeneous observations.
