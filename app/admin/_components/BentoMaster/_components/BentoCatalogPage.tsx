import { BentoMasterState } from '../_hooks/useBentoMaster';
import { NewBentoForm } from './NewBentoForm';
import { BentoCatalogCard } from './BentoCatalogCard';

type Props = {
  state: BentoMasterState;
};

export function BentoCatalogPage({ state }: Props) {
  const {
    bentos,
    editing,
    busyKey,
    newName,
    setNewName,
    newPrice,
    setNewPrice,
    newFile,
    setNewFile,
    handleCreateBento,
    updateEditing,
    handleUpload,
    handleBentoUpdate,
    deletingId,
    setDeletingId,
    showRetired,
    setShowRetired,
    retiredBentos,
    handleRetire,
    retireConfirm,
    cancelRetireConfirm,
    handleBentoDelete,
    handleRetireAndDelete,
    setMessage,
  } = state;

  return (
    <div className="bm-master">
      <div className="nt-h">
        <h2>弁当登録</h2>
      </div>


      <NewBentoForm
        newName={newName}
        onChangeName={setNewName}
        newPrice={newPrice}
        onChangePrice={setNewPrice}
        newFile={newFile}
        onChangeFile={setNewFile}
        busy={busyKey === 'new-bento'}
        onSubmit={handleCreateBento}
      />

      <h3 className="bm-master-title">
        登録済みの弁当<span className="cnt">{bentos.filter((b) => b.is_available).length}件</span>
      </h3>

      <div className="bm-master-list">
        <div className="bm-master-hd" aria-hidden="true">
          <span>写真</span>
          <span>商品名</span>
          <span>値段</span>
          <span />
        </div>

        {bentos
          .filter((b) => b.is_available)
          .map((bento) => {
            const value = editing[bento.id];
            if (!value) return null;

            return (
              <BentoCatalogCard
                key={bento.id}
                bento={bento}
                value={value}
                busy={busyKey === `bento-${bento.id}`}
                onChangeEditing={updateEditing}
                onUpload={handleUpload}
                onSave={handleBentoUpdate}
                confirmingDelete={deletingId === bento.id}
                onAskDelete={(target) => {
                  setMessage(null);
                  setDeletingId(target.id);
                }}
                onCancelDelete={() => setDeletingId(null)}
                onRetireAndDelete={handleRetireAndDelete}
                retireConfirm={
                  retireConfirm?.bentoId === bento.id ? retireConfirm : null
                }
                onConfirmRetire={(target) => handleRetire(target, true, true)}
                onCancelRetireConfirm={cancelRetireConfirm}
              />
            );
          })}
      </div>

      {/* ====================================================
          廃止した弁当

          注文が付いていて消せない弁当の置き場。
          一覧から片付けるのが目的なので、ふだんは閉じてある。
          ==================================================== */}

      {retiredBentos.length > 0 && (
        <div className="bm-retired">
          <button className="bm-retired-hd" onClick={() => setShowRetired(!showRetired)}>
            <span className="mk">{showRetired ? '▼' : '▶'}</span>
            廃止した弁当
            <span className="cnt">{retiredBentos.length}件</span>
          </button>

          {showRetired && (
            <>
              <p className="bm-retired-note">
                生徒のお品書きには出ません。献立の枠にも置けません。
                <br />
                過去の注文は残っているので、
                <b>「いつ・誰が・何を買ったか」の記録は消えません。</b>
                <br />
                注文が1件も無い弁当（テストで作ったものなど）は、ここから完全に削除できます。
              </p>

              <div className="bm-retired-list">
                {retiredBentos.map((bento) => {
                  const busy = busyKey === `bento-${bento.id}`;

                  return (
                    <div className="bm-retired-row" key={bento.id}>
                      <span className="nm">{bento.name}</span>
                      <span className="pr">¥{bento.price.toLocaleString()}</span>

                      {deletingId === bento.id ? (
                        <>
                          <span className="bm-master-ask">
                            完全に削除します。元にはもどせません。
                          </span>

                          <button
                            className="nt-btn bm-master-del-go"
                            onClick={() => handleBentoDelete(bento)}
                            disabled={busy}
                          >
                            {busy ? '削除中...' : '削除する'}
                          </button>

                          <button
                            className="nt-btn"
                            onClick={() => setDeletingId(null)}
                            disabled={busy}
                          >
                            やめる
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="nt-btn"
                            onClick={() => handleRetire(bento, false)}
                            disabled={busy}
                          >
                            {busy ? '処理中...' : 'もどす'}
                          </button>

                          <button
                            className="nt-btn bm-master-del"
                            onClick={() => {
                              setMessage(null);
                              setDeletingId(bento.id);
                            }}
                            disabled={busy}
                          >
                            削除
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
