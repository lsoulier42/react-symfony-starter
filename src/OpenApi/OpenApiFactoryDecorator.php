<?php

namespace App\OpenApi;

use ApiPlatform\OpenApi\Factory\OpenApiFactoryInterface;
use ApiPlatform\OpenApi\Model\SecurityScheme;
use ApiPlatform\OpenApi\OpenApi;

/**
 * Decorates the OpenAPI factory to declare the JWT bearer security scheme,
 * so the Swagger UI "Authorize" button can be used with the API.
 */
final class OpenApiFactoryDecorator implements OpenApiFactoryInterface
{
    public function __construct(private readonly OpenApiFactoryInterface $decorated)
    {
    }

    public function __invoke(array $context = []): OpenApi
    {
        $openApi = ($this->decorated)($context);
        $components = $openApi->getComponents();
        // withSecuritySchemes() only accepts an ArrayObject and returns a clone: the
        // schemes must therefore be rebuilt and re-attached through withComponents().
        $schemes = $components->getSecuritySchemes() ?? new \ArrayObject();
        $schemes['JWT'] = new SecurityScheme(
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
        );

        return $openApi->withComponents($components->withSecuritySchemes($schemes));
    }
}
