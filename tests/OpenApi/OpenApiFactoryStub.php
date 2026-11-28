<?php

namespace App\Tests\OpenApi;

use ApiPlatform\OpenApi\Factory\OpenApiFactoryInterface;
use ApiPlatform\OpenApi\OpenApi;

final class OpenApiFactoryStub implements OpenApiFactoryInterface
{
    /**
     * @var list<array<string, mixed>>
     */
    public array $contexts = [];

    public function __construct(private readonly OpenApi $openApi)
    {
    }

    public function __invoke(array $context = []): OpenApi
    {
        $this->contexts[] = $context;

        return $this->openApi;
    }
}
