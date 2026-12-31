---
title: "Teaching My Flower Classifier to Say I Don’t Know"
description: "My flower classifier called a car a flower. I compared ways to detect unfamiliar images, from softmax thresholds to energy scoring and contrastive k-NN."
date: 2026-12-31
tags: ["Machine Learning", "Learning in Public"]
---

After building my first classifier model, I could recognise something like 10 flower types from the Oxford 102 Flowers dataset. I had it online using Gradio on Hugging Face. I was so excited and rushed to show it to my family. They started uploading photos of our home plants, and of course, the flowers were not in the dataset that the model had been trained on. The general verdict was that this model was useless. Another interesting case was when we uploaded a photo of a car to the model, and it said that it was most likely a flower.

That got me interested in out-of-distribution (OOD) problems in machine learning. And surely, relying solely on a threshold applied to the maximum softmax probability was not enough.

## My first ideas

Before starting my research, I wanted to think for a bit and then compare my way of thinking to the research already done. I knew that I had raw logit values that, after applying softmax, become probabilities that sum up to 1. So if I added another class — `not_flower` — with enough diverse images, the model might be able to figure out that a car or a bike is not a flower. And if that failed, maybe I could train a smaller binary classifier as an entry gate before running the same image through the main model. But both of those solutions address the "not a flower" problem and don't do much when an unknown flower gets run through the model for classification.

Then I thought of cosine similarity. What if I compared the embedding of a new image to the embeddings of my training images and checked how far off it was? Yes, that would require some additional tuning, but I thought it would be a good starting point for my research. And that is the main reason I wanted to curate my own <a href="https://huggingface.co/datasets/vmmirchev/ornamental-plants-23" target="_blank" rel="noopener noreferrer">dataset</a>, along with a separate <a href="https://huggingface.co/datasets/vmmirchev/ornamental-plants-ood" target="_blank" rel="noopener noreferrer">dataset of OOD images</a>.

And my final thought was something similar to cosine similarity. I knew that there was an option to create a classifier using the k-nearest neighbours algorithm. The idea was to use the neighbourhoods formed by images of known classes and, when a new image arrived, check whether it fell within a certain distance of its nearest neighbours.

Turns out I was not that far off. Many of the common techniques that came up when I started reading on the topic were close to what I had in mind. One notable exception was the technique I implemented in my <a href="https://vmirchev.com/projects/flower-image-classification/" target="_blank" rel="noopener noreferrer">Petal project</a>.

## Comparing OOD techniques

The techniques that I encountered included contrastive k-NN, energy score, class prototypes, energy combined with embedding distance, one-class support vector machines, Mahalanobis distance and a few more. But as this is a learning experience, I decided to create this <a href="https://github.com/vmirchev/petal/blob/main/ml_api/notebooks/04_OOD_Benchmark.ipynb" target="_blank" rel="noopener noreferrer">notebook</a>, implement the techniques I had found online, see which gave the best results on my dataset and then explore the most promising ones in detail.

![Results table comparing out-of-distribution detection techniques](/images/ood/technique_results.png)

As seen from the results table, contrastive k-NN gave the highest unknown detection rate at 93.3%, with energy scoring coming second at 90.0% and max logit third at 83.3%.

What was particularly interesting, though, was that energy scoring achieved the highest AUROC (98.0%) and accepted 92.9% of the known images, compared to 87.4% for contrastive k-NN.

I decided that maximum softmax probability with threshold tuning would be my baseline. Since it detected 60.0% of the unknown images, I focused mainly on the techniques that improved upon it.

## Energy scoring

The energy-based solution I found particularly interesting because it had not crossed my mind and didn't require training a new model. In my implementation, it is a simple formula that sums the exponentials of the logits and then applies a logarithm:

`score = log(sum(exp(logits)))`

I used a temperature of 1 to keep the implementation simple.

![Diagram explaining energy scoring for unknown flowers](/images/ood/energy-score.png)

Then, with a separate set of unknown flower types, I could tune a threshold for that value. And voilà, within minutes (not counting the time it took to build a dataset), I had a basic filter to help stop online trolls from trying to break my classifier by posting pictures of cats and dogs, laughing at how incompetent AI is and asking why this is even needed when ChatGPT can already do it for them.

## Contrastive k-NN

I also explored contrastive k-NN, as it gave the highest unknown detection rate. The idea is simple — embed photos and learn a projection that brings embeddings of the same class closer together and separates those of different classes. Then, when a new photo is run through the model, find its five nearest neighbours in the projected embedding space. I reject the image when the mean cosine distance to those five training examples exceeds the cutoff.

Kinda cool.

![Diagram explaining contrastive k-nearest neighbours](/images/ood/contrastive-knn.png)

## Combining energy and embedding distance

What actually gave the best results in my additional internal tests was a combination of energy scoring and embedding distance. But the improvement was only around 2–3%, and the approach introduced additional complexity and training costs. As a portfolio project, I thought energy scoring alone was enough, especially considering its AUROC and known image acceptance rate.

![Diagram comparing combinations of energy scoring and embedding distance](/images/ood/ood-energy-combinations.png)

## One-class SVM and Mahalanobis distance

And two other things I just want to mention, as similar ideas ran through my head during the initial phase but I didn't mention them earlier, are one-class SVM and Mahalanobis distance.

The one-class SVM idea is to learn a decision boundary that encloses the region occupied by most of the known image embeddings and check whether a new image falls inside or outside that region. Unfortunately, that technique caught only 20.0% of the unknown images at the selected threshold, and I decided not to invest too much time in it, as the main concept was clear.

![One-class SVM decision boundary around known image embeddings](/images/ood/ood-one-class-svm.png)

Mahalanobis distance gave more interesting results. Again, from the table above, it matched the softmax method in terms of unknown detection, catching 60.0% of the unknown images. However, it had a slightly lower known acceptance rate and AUROC. Since my dataset is quite small, I can't be sure whether the results would remain the same as the data grows.

Now, the idea is to estimate the class centres from the training photos and then estimate a shared covariance matrix across classes. When a new photo comes in, calculate its covariance-adjusted distance to each class centre and reject it when even the closest class is too far away. The key being covariance-adjusted, not just plain distance.

![Diagram explaining Mahalanobis distance for out-of-distribution detection](/images/ood/ood-mahalanobis.png)

Euclidean distance measures how far an embedding is from the class centre in a straight line. Mahalanobis distance also takes into account how the training embeddings spread out together. In the diagram, A and B are about the same Euclidean distance from the centre. A follows the direction in which the training embeddings vary most, while B cuts across the narrow part of the cluster. That gives B a larger Mahalanobis distance.

![Points A and B have similar Euclidean distances from the centre, but B has a larger Mahalanobis distance](/images/ood/compare-with-euclidean.png)

## What comes next

It was fun exploring different techniques, and as usual, the more I learn, the deeper I want to dig. But for a successful transition into the ML/AI world, I have to move on with the project.

The direction it is heading in is creating a training pipeline, renting a remote host on which to train a model and then building a system around that ML model.

What started with my family breaking my first classifier has taught me that knowing when not to classify something can be just as important as knowing how to classify it.

And as I reach the end of the post, I realise that there is still no place for the ninja avatar, so I decided to end with him.

![Ninja avatar researching a flower classifier](/images/ood/ninja-flower-classifier-research-scene.png)
