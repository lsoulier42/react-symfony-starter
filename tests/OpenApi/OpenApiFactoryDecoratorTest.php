<?php

namespace App\Tests\OpenApi;

use ApiPlatform\OpenApi\Model\Components;
use ApiPlatform\OpenApi\Model\Info;
use ApiPlatform\OpenApi\Model\Paths;
use ApiPlatform\OpenApi\Model\SecurityScheme;
use ApiPlatform\OpenApi\OpenApi;
use App\OpenApi\OpenApiFactoryDecorator;
use PHPUnit\Framework\TestCase;

final class OpenApiFactoryDecoratorTest extends TestCase
{
    private static function openApi(): OpenApi
    {
        return new OpenApi(new Info(title: 'Starter Kit API', version: '1.0.0'), [], new Paths());
    }

    public function testAddsTheJwtBearerScheme(): void
    {
        $decorator = new OpenApiFactoryDecorator(new OpenApiFactoryStub(self::openApi()));

        $schemes = $decorator()->getComponents()->getSecuritySchemes();

        self::assertNotNull($schemes);
        self::assertArrayHasKey('JWT', $schemes);

        $scheme = $schemes['JWT'];
        self::assertInstanceOf(SecurityScheme::class, $scheme);
        self::assertSame('http', $scheme->getType());
        self::assertSame('bearer', $scheme->getScheme());
        self::assertSame('JWT', $scheme->getBearerFormat());
    }

    public function testKeepsTheSchemesAlreadyDeclared(): void
    {
        $openApi = self::openApi()->withComponents(
            (new Components())->withSecuritySchemes(new \ArrayObject([
                'ApiKey' => new SecurityScheme(type: 'apiKey', name: 'X-API-KEY', in: 'header'),
            ])),
        );

        $schemes = (new OpenApiFactoryDecorator(new OpenApiFactoryStub($openApi)))()
            ->getComponents()
            ->getSecuritySchemes();

        self::assertNotNull($schemes);
        self::assertCount(2, $schemes);
        self::assertArrayHasKey('ApiKey', $schemes);
        self::assertArrayHasKey('JWT', $schemes);
    }

    public function testForwardsTheContextAndPreservesTheDocument(): void
    {
        $stub = new OpenApiFactoryStub(self::openApi());

        $result = (new OpenApiFactoryDecorator($stub))(['groups' => ['user:read']]);

        self::assertSame('Starter Kit API', $result->getInfo()->getTitle());
        self::assertSame([['groups' => ['user:read']]], $stub->contexts);
    }

    public function testDefaultsToAnEmptyContext(): void
    {
        $stub = new OpenApiFactoryStub(self::openApi());

        (new OpenApiFactoryDecorator($stub))();

        self::assertSame([[]], $stub->contexts);
    }
}
