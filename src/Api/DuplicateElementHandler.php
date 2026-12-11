<?php

namespace DNADesign\Elemental\Api;

use DNADesign\Elemental\Models\BaseElement;
use SilverStripe\Admin\Api\ApiContext;
use SilverStripe\Core\Injector\Injectable;

/**
 * Action duplicate: copies the block as a draft in the same area, directly after the original.
 */
class DuplicateElementHandler
{
    use Injectable;

    public function handle(ApiContext $context, array $data): BaseElement
    {
        /** @var BaseElement $block */
        $block = $context->getRecord();
        $copy = $block->duplicate();
        $position = (int) $block->Sort + 1;
        $later = BaseElement::get()
            ->filter(['ParentID' => $block->ParentID, 'Sort:GreaterThan' => (int) $block->Sort])
            ->exclude('ID', $copy->ID)
            ->sort(['Sort' => 'ASC', 'ID' => 'ASC']);
        foreach ($later as $sibling) {
            $sibling->Sort = (int) $sibling->Sort + 1;
            $sibling->write();
        }
        $copy->Sort = $position;
        $copy->write();
        return $copy;
    }
}
