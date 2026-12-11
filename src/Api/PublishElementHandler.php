<?php

namespace DNADesign\Elemental\Api;

use SilverStripe\Admin\Api\ApiContext;
use SilverStripe\Admin\Api\ApiException;
use SilverStripe\Core\Injector\Injectable;

/**
 * Action publish: writes the block and the records it owns to the live stage.
 */
class PublishElementHandler
{
    use Injectable;

    public function handle(ApiContext $context, array $data): void
    {
        if (!$context->getRecord()->publishRecursive()) {
            throw new ApiException(422, 'publish_failed', 'The block could not be published.');
        }
    }
}
