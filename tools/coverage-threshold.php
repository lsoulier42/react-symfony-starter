<?php

declare(strict_types=1);

/**
 * Garde-fou de couverture pour la CI.
 *
 * Lit le rapport Clover produit par PHPUnit et échoue (code 1) dès que le
 * pourcentage de lignes couvertes passe sous le seuil minimal demandé.
 *
 * Usage : php tools/coverage-threshold.php [chemin/clover.xml] [seuil]
 * Le seuil peut aussi venir de la variable d'environnement COVERAGE_MIN.
 */

$cloverPath = $argv[1] ?? 'build/coverage/clover.xml';
$rawMinimum = $argv[2] ?? getenv('COVERAGE_MIN');
$minimum = false === $rawMinimum || '' === $rawMinimum ? 80.0 : (float) $rawMinimum;

if (!is_file($cloverPath)) {
    fwrite(STDERR, sprintf("Rapport de couverture introuvable : %s\n", $cloverPath));
    exit(2);
}

$xml = simplexml_load_file($cloverPath);
if (false === $xml) {
    fwrite(STDERR, sprintf("Rapport de couverture illisible : %s\n", $cloverPath));
    exit(2);
}

$metrics = $xml->project->metrics;
$statements = (int) $metrics['statements'];
$covered = (int) $metrics['coveredstatements'];

if (0 === $statements) {
    fwrite(STDERR, "Aucune instruction mesurée : vérifiez la section <source> de phpunit.xml.dist.\n");
    exit(2);
}

$percent = 100 * $covered / $statements;

printf(
    "Couverture des lignes : %.2f %% (%d/%d instructions) — seuil minimal %.2f %%\n",
    $percent,
    $covered,
    $statements,
    $minimum,
);

if ($percent < $minimum) {
    fwrite(STDERR, sprintf("Couverture insuffisante : %.2f %% < %.2f %%\n", $percent, $minimum));
    exit(1);
}
