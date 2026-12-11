<?php

namespace DNADesign\Elemental\Api;

use SilverStripe\Admin\Api\ApiContext;
use SilverStripe\Admin\Api\ApiException;
use SilverStripe\Control\HTTPResponse;
use SilverStripe\Core\Injector\Injectable;

/**
 * Action archive: removes the block from the draft and the live stage. Answers 204.
 */
class ArchiveElementHandler
{
    use Injectable;

    public function handle(ApiContext $context, array $data): HTTPResponse
    {
        if (!$context->getRecord()->doArchive()) {
            throw new ApiException(422, 'archive_failed', 'The block could not be archived.');
        }
        return HTTPResponse::create('', 204);
    }
}
