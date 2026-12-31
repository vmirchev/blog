---
title: "Why a Pretrained Model Is Not Enough"
description: "A bit of a technical post, but I think it is important to showcase my way of thinking when starting a new ML project."
date: 2026-12-01
tags: ["Machine Learning", "Learning in Public"]
---

While learning, I came across Daniel Bourke's diagram explaining the ML project lifecycle. One of the first steps is collecting data. But nowadays, we have thousands of pretrained models available on Hugging Face, just waiting for us to run inference on our data.

So why bother collecting our own?

The challenge I have set for myself is to build a system around classifying flowers and matching the model predictions against a toxicity database.

I could easily use <a href="https://huggingface.co/PlantNet/plantnet-300k-v2-cnxt" target="_blank" rel="noopener noreferrer">plantnet-300k-v2-cnxt</a>, a 1,000-species plant classifier obtained by fine-tuning a DINOv3 ConvNeXt-Tiny model.

But there is a problem with using it directly. Without my own evaluation data, I have no independent way of knowing whether the model performs well enough for my specific use case. I would have to rely on the metrics provided by PlantNet and keep my fingers crossed.

Having a classifier that supports 1,000 plant species is impressive, but the number of supported classes tells me little about how reliably it will perform in my application.

I did try the model in an experimental notebook, but downloading a pretrained model from Hugging Face and running inference on it is not something I consider worth sharing on its own.

## Why do I need my own dataset?

There are a number of reasons:

- To have independent validation and test sets.
- To compare different models against the same benchmark.
- To understand where the model fails and which classes it confuses.
- To inspect which image regions affect the model's predictions the most (link to previous article).
- To evaluate prediction confidence and deal with unknown classes! And that is going to be the topic of my next article.
- To reproduce experiments and detect regressions when training new models.
- To make the data accessible from remote training environments.

<!-- tts:skip:start -->

And important note, but not a requirement

- To have data with licences that allow reuse and redistribution.

<!-- tts:skip:end -->

## Collecting the data

![Looking for data](/images/looking-for-data.png)

Now, how do I collect flower images with copyright restrictions in mind?

I created a system for fetching openly licensed images from Wikimedia Commons and iNaturalist, with an option for synthetic images.

I deliberately chose not to rely exclusively on synthetic data because differences between synthetic and real-world images can negatively affect model generalization. This is known as the synthetic-to-real domain gap.

To streamline dataset preparation for the cat-safe flower classifier, I built **Plant Photo Review**, a lightweight Flask application that manages the entire data curation workflow:

- **Image acquisition** — downloading images, tracking their sources and detecting duplicates using SHA hashes.
- **AI-assisted labeling** — using the PlantNet API to suggest species labels.
- **Human-in-the-loop review** — manually accepting, rejecting, correcting labels and annotating images.
- **Cloud storage** — uploading images to Cloudflare R2 and synchronizing local and remote storage.
- **Dataset versioning** — exporting curated images into train, validation and test splits, including source provenance and per-class statistics.

Only manually reviewed images whose selected labels match their intended plant class are included in the exported dataset.

Because my 2014 MacBook Pro cannot run Docker in its current setup, I decided to keep the application lightweight, with minimal dependencies. It uses SQLite for metadata management, and I keep the database file alongside the source code in my personal Git repository.

That way, I can work on the dataset even from the old laptop I use to watch movies on.

The goal was not to build a production-grade data platform but to create a practical, reusable tool that reduces manual effort, improves dataset quality and makes dataset preparation more reproducible. 

## Moving beyond the notebook

Most of the time, while researching and diving into different ML techniques, I was using Google Colab, so it made sense to keep the data in Google Drive.

I had an initial dataset export stored as a ZIP archive. In each session, I would simply mount the drive, unzip the contents and start experimenting.

But as the project grew beyond the notebook phase, I needed a way to access the dataset from anywhere.

The goal was to simplify training on remote machines because I am GPU-poor. To build a complete training pipeline, I needed to be able to run training without relying on a Google Colab or Kaggle notebook.

Since I was working with openly licensed images, it made sense to make the dataset public. And an easy way to distribute ML datasets is through Hugging Face.

My dataset is available here: <a href="https://huggingface.co/datasets/vmmirchev/ornamental-plants-23" target="_blank" rel="noopener noreferrer">Ornamental Plants — 23 Classes</a>.

I can now connect to a remote runtime, download a specific dataset version and train a model. There is a lot more to building a complete training pipeline, but this workflow makes the data accessible and the experiments reproducible.

It also allows me to incorporate problematic production images into future dataset versions while keeping my independent test set protected from training contamination.

## Owning the data lifecycle

What started as a simple attempt to classify flowers turned into a lesson about the importance of owning the data lifecycle.

Models can be replaced. Architectures can change. New pretrained models will continue to appear on Hugging Face. But having my own curated, versioned dataset allows me to evaluate these models independently and continuously improve the system.

The dataset is no longer just an input to my training notebook. It is a reusable asset of the entire ML system.

And having control over that asset allows me to tackle another important problem: what happens when the user submits an image of something my classifier has never learned to recognize?

That will be the topic of my next article.
