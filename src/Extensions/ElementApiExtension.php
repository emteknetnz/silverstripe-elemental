<?php

namespace DNADesign\Elemental\Extensions;

use DNADesign\Elemental\Models\BaseElement;
use SilverStripe\Core\Extension;
use SilverStripe\Security\Member;

/**
 * Adds what the block list shows to meta in the REST admin API: the block type and a plain-text summary.
 *
 * @extends Extension<BaseElement>
 */
class ElementApiExtension extends Extension
{
    public function updateApiMeta(array &$meta, ?Member $member): void
    {
        $block = $this->getOwner();
        $meta['typeTitle'] = (string) $block->getType();
        $meta['summary'] = trim(strip_tags((string) $block->getSummary()));
    }
}
