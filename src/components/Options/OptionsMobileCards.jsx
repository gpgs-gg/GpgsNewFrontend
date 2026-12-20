import React from "react";
import { Eye, Pencil, Trash2, ChevronDown, ChevronRight } from "lucide-react";

const OptionsMobileCards = ({
  apiData,
  expandedRow,
  setExpandedRow,
  showActions,
  canViewDynamicOptions,
  canEditDynamicOptions,
  canDeleteDynamicOptions,
  deleting,
  setDeleteId,
  setShowDeleteModal,
  navigate,
}) => {
  return (
    <div className="md:hidden flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50">
      {apiData.length === 0 ? (
        <div className="text-center py-10 text-gray-500">No Records Found</div>
      ) : (
        apiData.map((category) => {
          const totalOptions = category.items?.length || 0;
          const isExpanded = expandedRow === category._id;

          return (
            <div
              key={category._id}
              className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden"
            >
              <div className="p-3 space-y-3">
                {/* CATEGORY */}
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400 uppercase">Category</p>

                    <h3 className="font-semibold text-gray-800 break-words">
                      {category.categoryName}
                    </h3>
                  </div>

                  <span className="shrink-0 bg-gray-100 px-3 py-1 rounded-lg text-xs font-semibold">
                    {totalOptions} Options
                  </span>
                </div>

                {/* DESCRIPTION */}
                <div>
                  <p className="text-xs text-gray-400 mb-1">Description</p>

                  <p className="text-sm text-gray-600 break-words">
                    {category.description || "-"}
                  </p>
                </div>

                {/* EXPAND OPTIONS */}
                <button
                  onClick={() =>
                    setExpandedRow(isExpanded ? null : category._id)
                  }
                  className="w-full flex justify-between items-center border border-gray-200 rounded-lg px-3 py-2 text-sm hover:bg-gray-50"
                >
                  <span>{isExpanded ? "Hide Options" : "View Options"}</span>

                  {isExpanded ? (
                    <ChevronDown size={17} />
                  ) : (
                    <ChevronRight size={17} />
                  )}
                </button>

                {/* OPTIONS */}
                {isExpanded && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2">
                    {category.items?.length > 0 ? (
                      category.items.map((item, index) => (
                        <div
                          key={item._id || index}
                          className="text-sm text-gray-700 border-b border-gray-200 last:border-0 pb-2 last:pb-0 break-words"
                        >
                          {index + 1}. {item.label}
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">No options found.</p>
                    )}
                  </div>
                )}
              </div>

              {/* ACTION BUTTONS */}
              {showActions && (
                <div className="border-t border-gray-200 p-3 flex justify-end gap-2">
                  {canViewDynamicOptions && (
                    <button
                      onClick={() => navigate(`/options/edit/${category._id}`)}
                      className="p-2 bg-blue-100 rounded-lg hover:bg-blue-200"
                    >
                      <Eye size={16} />
                    </button>
                  )}

                  {canEditDynamicOptions && (
                    <button
                      onClick={() => navigate(`/options/edit/${category._id}`)}
                      className="p-2 bg-yellow-100 rounded-lg hover:bg-yellow-200"
                    >
                      <Pencil size={16} />
                    </button>
                  )}

                  {canDeleteDynamicOptions && (
                    <button
                      onClick={() => {
                        setDeleteId(category._id);
                        setShowDeleteModal(true);
                      }}
                      disabled={deleting}
                      className="p-2 bg-red-100 rounded-lg hover:bg-red-200 disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};

export default OptionsMobileCards;