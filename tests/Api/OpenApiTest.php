<?php

namespace App\Tests\Api;

use App\Tests\AbstractApiTestCase;

/**
 * Locks the JWT security scheme end to end: the decorator must survive the real
 * OpenAPI factory chain and the HTTP layer, not only the unit test.
 *
 * The JSON document is served as `jsonopenapi` (application/vnd.openapi+json),
 * the only JSON entry of api_platform.docs_formats in this project:
 * /api/docs.json is therefore not a valid URL here.
 */
final class OpenApiTest extends AbstractApiTestCase
{
    /**
     * @return array<string, mixed>
     */
    private function fetchDocument(): array
    {
        $response = static::createClient()->request('GET', '/api/docs.jsonopenapi', [
            // The test client defaults to application/ld+json, which the documentation
            // endpoint does not serve: the format must be requested explicitly.
            'headers' => ['Accept' => 'application/vnd.openapi+json'],
        ]);

        $this->assertResponseIsSuccessful();
        $this->assertResponseHeaderSame('content-type', 'application/vnd.openapi+json');

        $decoded = json_decode((string) $response->getContent(), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($decoded);

        /** @var array<string, mixed> $document */
        $document = $decoded;

        return $document;
    }

    public function testDocsExposeTheJwtSecurityScheme(): void
    {
        $document = $this->fetchDocument();

        self::assertArrayHasKey('components', $document);
        $components = $document['components'];
        self::assertIsArray($components);

        self::assertArrayHasKey('securitySchemes', $components);
        $schemes = $components['securitySchemes'];
        self::assertIsArray($schemes);
        self::assertArrayHasKey('JWT', $schemes);

        $scheme = $schemes['JWT'];
        self::assertIsArray($scheme);
        self::assertSame('http', $scheme['type'] ?? null);
        self::assertSame('bearer', $scheme['scheme'] ?? null);
        self::assertSame('JWT', $scheme['bearerFormat'] ?? null);
    }

    public function testDocsExposeTheApiPaths(): void
    {
        $document = $this->fetchDocument();

        $info = $document['info'] ?? null;
        self::assertIsArray($info);
        self::assertSame('Starter Kit API', $info['title'] ?? null);

        $paths = $document['paths'] ?? null;
        self::assertIsArray($paths);
        // /api/login is auto-documented, /api/users comes from the ApiResource;
        // /api/me is a plain Symfony route and therefore absent from the document.
        self::assertArrayHasKey('/api/login', $paths);
        self::assertArrayHasKey('/api/users', $paths);
    }
}
