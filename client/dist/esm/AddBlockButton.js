import { jsxs, Fragment, jsx } from "react/jsx-runtime";
import { useState } from "react";
import PropTypes from "prop-types";
import { callApi } from "@silverstripe/admin";
const AddBlockButton = ({ area, types, onAdded }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const create = async (className) => {
    setIsOpen(false);
    setErrorMessage(null);
    try {
      const created = await callApi("POST", `/admin/api/elemental/elemental-areas/${area}/elements`, { ClassName: className });
      onAdded(created);
    } catch (error) {
      setErrorMessage(error.message);
    }
  };
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        className: "element-editor__add",
        "aria-expanded": isOpen,
        onClick: () => setIsOpen(!isOpen),
        children: "Add new block"
      }
    ),
    isOpen && /* @__PURE__ */ jsx("div", { className: "element-editor__types", children: types.map(({ className, title }) => /* @__PURE__ */ jsx("button", { type: "button", onClick: () => create(className), children: title }, className)) }),
    errorMessage && /* @__PURE__ */ jsx("div", { role: "alert", children: errorMessage })
  ] });
};
AddBlockButton.propTypes = {
  area: PropTypes.number.isRequired,
  types: PropTypes.arrayOf(PropTypes.shape({ className: PropTypes.string, title: PropTypes.string })).isRequired,
  onAdded: PropTypes.func.isRequired
};
export {
  AddBlockButton as default
};
